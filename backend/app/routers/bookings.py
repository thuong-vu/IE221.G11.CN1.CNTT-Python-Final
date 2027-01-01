"""Đặt phòng, check-in, check-out."""

from typing import Literal

from fastapi import APIRouter
from sqlalchemy import select

from .. import crud
from ..auth import DB, CurrentUser
from ..booking_logic import BookingManager, calculate_bill
from ..models import Booking
from ..schemas import BillOut, BookingIn, BookingOut, CheckOutIn, InvoiceOut

router = APIRouter(prefix="/bookings", tags=["Đặt phòng"])


@router.get("", response_model=list[BookingOut])
def list_bookings(
    db: DB,
    user: CurrentUser,
    status: Literal["booked", "checked_in", "checked_out", "cancelled"] | None = None,
):
    # shortcut: trả về toàn bộ danh sách, thêm phân trang khi có hàng nghìn lượt đặt
    query = select(Booking).order_by(Booking.check_in.desc(), Booking.id.desc())
    if status:
        query = query.where(Booking.status == status)
    return db.scalars(query).all()


@router.post("", status_code=201, response_model=BookingOut)
def create_booking(data: BookingIn, db: DB, user: CurrentUser):
    return BookingManager(db).create(data)


@router.get("/{booking_id}", response_model=BookingOut)
def get_booking(booking_id: int, db: DB, user: CurrentUser):
    return crud.get_or_404(db, Booking, booking_id, "Không tìm thấy lượt đặt phòng")


@router.get("/{booking_id}/bill", response_model=BillOut)
def preview_bill(booking_id: int, db: DB, user: CurrentUser):
    """Xem trước số tiền nếu trả phòng hôm nay."""
    booking = crud.get_or_404(db, Booking, booking_id, "Không tìm thấy lượt đặt phòng")
    return calculate_bill(booking)


@router.post("/{booking_id}/check-in", response_model=BookingOut)
def check_in(booking_id: int, db: DB, user: CurrentUser):
    return BookingManager(db).check_in(booking_id)


@router.post("/{booking_id}/cancel", response_model=BookingOut)
def cancel(booking_id: int, db: DB, user: CurrentUser):
    return BookingManager(db).cancel(booking_id)


@router.post("/{booking_id}/check-out", response_model=InvoiceOut)
def check_out(booking_id: int, data: CheckOutIn, db: DB, user: CurrentUser):
    return BookingManager(db).check_out(booking_id, data.payment_method, user)
