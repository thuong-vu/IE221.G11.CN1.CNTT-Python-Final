"""Các bảng trong database. Tiền lưu bằng số nguyên vì VND không có số lẻ."""

from datetime import date, datetime

from sqlalchemy import BigInteger, DateTime, ForeignKey, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    username: Mapped[str] = mapped_column(unique=True)
    password_hash: Mapped[str]
    full_name: Mapped[str]
    phone: Mapped[str]
    role: Mapped[str] = mapped_column(default="receptionist")  # admin | receptionist
    status: Mapped[str] = mapped_column(default="pending")  # pending | active | locked


class Customer(Base):
    __tablename__ = "customers"

    id: Mapped[int] = mapped_column(primary_key=True)
    full_name: Mapped[str]
    phone: Mapped[str]
    id_number: Mapped[str] = mapped_column(unique=True)  # CCCD hoặc hộ chiếu
    address: Mapped[str] = mapped_column(default="")


class RoomType(Base):
    __tablename__ = "room_types"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(unique=True)
    price: Mapped[int] = mapped_column(BigInteger)  # giá mỗi đêm
    capacity: Mapped[int]
    description: Mapped[str] = mapped_column(default="")


class Room(Base):
    __tablename__ = "rooms"

    id: Mapped[int] = mapped_column(primary_key=True)
    number: Mapped[str] = mapped_column(unique=True)
    floor: Mapped[int]
    room_type_id: Mapped[int] = mapped_column(ForeignKey("room_types.id"))
    # ready | cleaning | maintenance. "Đang ở" được suy ra từ bảng bookings.
    condition: Mapped[str] = mapped_column(default="ready")

    room_type: Mapped[RoomType] = relationship()


class Booking(Base):
    __tablename__ = "bookings"

    id: Mapped[int] = mapped_column(primary_key=True)
    customer_id: Mapped[int] = mapped_column(ForeignKey("customers.id"))
    room_id: Mapped[int] = mapped_column(ForeignKey("rooms.id"))
    check_in: Mapped[date]
    check_out: Mapped[date]
    guests: Mapped[int]
    price_per_night: Mapped[int] = mapped_column(BigInteger)  # giá chốt lúc đặt
    # booked | checked_in | checked_out | cancelled
    status: Mapped[str] = mapped_column(default="booked")

    customer: Mapped[Customer] = relationship()
    room: Mapped[Room] = relationship()
    invoice: Mapped["Invoice | None"] = relationship(back_populates="booking")


class Invoice(Base):
    __tablename__ = "invoices"

    id: Mapped[int] = mapped_column(primary_key=True)
    booking_id: Mapped[int] = mapped_column(ForeignKey("bookings.id"), unique=True)
    created_by_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    nights: Mapped[int]
    total: Mapped[int] = mapped_column(BigInteger)
    payment_method: Mapped[str]  # cash | transfer | card
    paid_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    booking: Mapped[Booking] = relationship(back_populates="invoice")
    created_by: Mapped[User] = relationship()
