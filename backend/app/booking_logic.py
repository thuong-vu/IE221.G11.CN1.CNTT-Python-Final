"""Nghiệp vụ chính: đặt phòng, nhận phòng, trả phòng, tính tiền."""

from datetime import date

from fastapi import HTTPException
from sqlalchemy import and_, or_, select
from sqlalchemy.orm import Session

from .database import today
from .models import Booking, Customer, Invoice, Room, User
from .schemas import BookingIn


def busy_room_ids(check_in: date, check_out: date):
    """Câu truy vấn lấy id các phòng đã bận trong khoảng [check_in, check_out).

    Hai khoảng ngày giao nhau khi: bắt đầu A < kết thúc B và kết thúc A > bắt đầu B.
    Ngày trả của khách trước được trùng ngày nhận của khách sau.
    """
    overlap = and_(
        Booking.status.in_(["booked", "checked_in"]),
        Booking.check_in < check_out,
        Booking.check_out > check_in,
    )
    if check_in <= today():
        # Khách ở quá hạn chưa trả phòng thì hôm nay phòng vẫn bận
        overlap = or_(overlap, Booking.status == "checked_in")
    return select(Booking.room_id).where(overlap)


def calculate_bill(booking: Booking) -> dict:
    """Tính theo số đêm thực tế đến hôm nay, tối thiểu 1 đêm."""
    nights = max(1, (today() - booking.check_in).days)
    return {"nights": nights, "total": nights * booking.price_per_night}


class BookingManager:
    """Khóa dòng (with_for_update) để hai lễ tân thao tác cùng lúc không gây sai dữ liệu."""

    def __init__(self, db: Session):
        self.db = db

    def _lock(self, model, item_id: int, message: str):
        item = self.db.get(model, item_id, with_for_update=True)
        if item is None:
            raise HTTPException(404, message)
        return item

    def _lock_booking(self, booking_id: int, status: str) -> Booking:
        booking = self._lock(Booking, booking_id, "Không tìm thấy lượt đặt phòng")
        if booking.status != status:
            raise HTTPException(409, "Trạng thái lượt đặt không cho phép thao tác này")
        return booking

    def _mark_checked_in(self, booking: Booking, room: Room):
        staying = select(Booking.id).where(
            Booking.room_id == room.id, Booking.status == "checked_in"
        )
        if self.db.scalar(staying):
            raise HTTPException(409, "Khách trước chưa trả phòng")
        if room.condition != "ready":
            raise HTTPException(409, "Phòng chưa sẵn sàng (đang dọn hoặc bảo trì)")
        booking.status = "checked_in"

    def create(self, data: BookingIn) -> Booking:
        if data.check_in < today():
            raise HTTPException(400, "Ngày nhận không được ở quá khứ")
        if data.check_out <= data.check_in:
            raise HTTPException(400, "Ngày trả phải sau ngày nhận")
        if data.check_in_now and data.check_in != today():
            raise HTTPException(400, "Chỉ nhận phòng ngay khi ngày nhận là hôm nay")
        if self.db.get(Customer, data.customer_id) is None:
            raise HTTPException(404, "Không tìm thấy khách")

        # Khóa phòng trước khi kiểm tra để không bị đặt trùng
        room = self._lock(Room, data.room_id, "Không tìm thấy phòng")
        if room.condition == "maintenance":
            raise HTTPException(409, "Phòng đang bảo trì")
        if data.guests > room.room_type.capacity:
            raise HTTPException(400, f"Phòng chỉ ở tối đa {room.room_type.capacity} khách")
        busy = busy_room_ids(data.check_in, data.check_out).where(Booking.room_id == room.id)
        if self.db.scalar(busy.limit(1)):
            raise HTTPException(409, "Phòng đã có người đặt trong khoảng ngày này")

        booking = Booking(
            **data.model_dump(exclude={"check_in_now"}),
            price_per_night=room.room_type.price,
            status="booked",
        )
        if data.check_in_now:
            self._mark_checked_in(booking, room)
        self.db.add(booking)
        self.db.commit()
        return booking

    def check_in(self, booking_id: int) -> Booking:
        booking = self._lock_booking(booking_id, "booked")
        if today() < booking.check_in:
            raise HTTPException(409, "Chưa đến ngày nhận phòng")
        if today() >= booking.check_out:
            raise HTTPException(409, "Lượt đặt đã quá ngày trả, hãy hủy và đặt lại")
        room = self._lock(Room, booking.room_id, "Không tìm thấy phòng")
        self._mark_checked_in(booking, room)
        self.db.commit()
        return booking

    def cancel(self, booking_id: int) -> Booking:
        booking = self._lock_booking(booking_id, "booked")
        booking.status = "cancelled"
        self.db.commit()
        return booking

    def check_out(self, booking_id: int, payment_method: str, user: User) -> Invoice:
        """Lập hóa đơn, kết thúc lượt ở và chuyển phòng sang "đang dọn" trong một transaction."""
        booking = self._lock_booking(booking_id, "checked_in")
        room = self._lock(Room, booking.room_id, "Không tìm thấy phòng")
        invoice = Invoice(
            booking=booking,
            created_by=user,
            payment_method=payment_method,
            **calculate_bill(booking),
        )
        self.db.add(invoice)
        booking.status = "checked_out"
        room.condition = "cleaning"
        self.db.commit()
        return invoice
