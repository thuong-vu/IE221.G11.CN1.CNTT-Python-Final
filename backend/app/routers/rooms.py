"""Quản lý loại phòng, phòng và tìm phòng trống."""

from datetime import date

from fastapi import APIRouter, HTTPException
from sqlalchemy import select

from .. import crud
from ..auth import DB, AdminUser, CurrentUser
from ..booking_logic import busy_room_ids
from ..database import today
from ..models import Booking, Room, RoomType
from ..schemas import ConditionIn, RoomIn, RoomOut, RoomStatusOut, RoomTypeIn, RoomTypeOut

router = APIRouter(tags=["Phòng"])


# ----- Loại phòng -----
@router.get("/room-types", response_model=list[RoomTypeOut])
def list_room_types(db: DB, user: CurrentUser):
    return db.scalars(select(RoomType).order_by(RoomType.price)).all()


@router.post("/room-types", status_code=201, response_model=RoomTypeOut)
def create_room_type(data: RoomTypeIn, db: DB, admin: AdminUser):
    return crud.create(db, RoomType, data.model_dump())


@router.put("/room-types/{type_id}", response_model=RoomTypeOut)
def update_room_type(type_id: int, data: RoomTypeIn, db: DB, admin: AdminUser):
    return crud.update(db, RoomType, type_id, data.model_dump())


@router.delete("/room-types/{type_id}", status_code=204)
def delete_room_type(type_id: int, db: DB, admin: AdminUser):
    crud.delete(db, RoomType, type_id)


# ----- Phòng -----
def rooms_with_status(db) -> list[RoomStatusOut]:
    """Danh sách phòng kèm trạng thái hôm nay."""
    current = {}
    bookings = db.scalars(
        select(Booking)
        .where(Booking.status.in_(["booked", "checked_in"]), Booking.check_in <= today())
        .order_by(Booking.id)
    )
    for booking in bookings:
        # Khách đang ở được ưu tiên hơn lượt đặt trước; lượt đặt đã qua ngày trả thì bỏ qua
        if booking.status == "checked_in":
            current[booking.room_id] = booking
        elif booking.check_out > today():
            current.setdefault(booking.room_id, booking)

    result = []
    for room in db.scalars(select(Room).order_by(Room.floor, Room.number)):
        booking = current.get(room.id)
        status = room.condition
        if booking and booking.status == "checked_in":
            status = "occupied"
        elif booking and room.condition == "ready":
            status = "reserved"
        result.append(
            RoomStatusOut(
                **RoomOut.model_validate(room).model_dump(),
                status=status,
                guest=booking.customer.full_name if booking else None,
                booking_id=booking.id if booking else None,
            )
        )
    return result


@router.get("/rooms", response_model=list[RoomStatusOut])
def list_rooms(db: DB, user: CurrentUser):
    return rooms_with_status(db)


@router.get("/rooms/available", response_model=list[RoomOut])
def available_rooms(
    check_in: date, check_out: date, db: DB, user: CurrentUser, guests: int = 1
):
    if check_out <= check_in:
        raise HTTPException(400, "Ngày trả phải sau ngày nhận")
    query = (
        select(Room)
        .join(RoomType)
        .where(
            Room.condition != "maintenance",
            RoomType.capacity >= guests,
            Room.id.not_in(busy_room_ids(check_in, check_out)),
        )
        .order_by(RoomType.price, Room.number)
    )
    return db.scalars(query).all()


@router.post("/rooms", status_code=201, response_model=RoomOut)
def create_room(data: RoomIn, db: DB, admin: AdminUser):
    crud.get_or_404(db, RoomType, data.room_type_id, "Không tìm thấy loại phòng")
    return crud.create(db, Room, data.model_dump())


@router.put("/rooms/{room_id}", response_model=RoomOut)
def update_room(room_id: int, data: RoomIn, db: DB, admin: AdminUser):
    crud.get_or_404(db, RoomType, data.room_type_id, "Không tìm thấy loại phòng")
    return crud.update(db, Room, room_id, data.model_dump())


@router.put("/rooms/{room_id}/condition", response_model=RoomOut)
def change_condition(room_id: int, data: ConditionIn, db: DB, user: CurrentUser):
    room = db.get(Room, room_id, with_for_update=True)
    if room is None:
        raise HTTPException(404, "Không tìm thấy phòng")
    occupied = select(Booking.id).where(
        Booking.room_id == room_id, Booking.status == "checked_in"
    )
    if db.scalar(occupied):
        raise HTTPException(409, "Phòng đang có khách, không đổi trạng thái được")
    room.condition = data.condition
    db.commit()
    return room


@router.delete("/rooms/{room_id}", status_code=204)
def delete_room(room_id: int, db: DB, admin: AdminUser):
    crud.delete(db, Room, room_id)
