"""Kiểm tra dữ liệu gửi lên (…In) và định dạng dữ liệu trả về (…Out)."""

from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
Text = Annotated[str, StringConstraints(strip_whitespace=True, max_length=255)]
Phone = Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^\+?\d{9,15}$")]
IdNumber = Annotated[
    str, StringConstraints(strip_whitespace=True, to_upper=True, pattern=r"^[A-Za-z0-9]{6,20}$")
]
Username = Annotated[
    str, StringConstraints(strip_whitespace=True, to_lower=True, pattern=r"^[A-Za-z0-9_.]{3,30}$")
]
Password = Annotated[str, Field(min_length=8, max_length=72)]
Money = Annotated[int, Field(ge=0, le=1_000_000_000)]
Role = Literal["admin", "receptionist"]


class Out(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ----- Tài khoản -----
class LoginIn(BaseModel):
    username: str
    password: str


class RegisterIn(BaseModel):
    username: Username
    password: Password
    full_name: Name
    phone: Phone


class UserCreate(RegisterIn):
    role: Role


class UserUpdate(BaseModel):
    full_name: Name
    phone: Phone
    role: Role
    status: Literal["pending", "active", "locked"]
    password: Password | None = None  # chỉ gửi khi muốn đặt lại mật khẩu


class UserOut(Out):
    id: int
    username: str
    full_name: str
    phone: str
    role: str
    status: str


# ----- Khách -----
class CustomerIn(BaseModel):
    full_name: Name
    phone: Phone
    id_number: IdNumber
    address: Text = ""


class CustomerOut(Out):
    id: int
    full_name: str
    phone: str
    id_number: str
    address: str


# ----- Phòng -----
class RoomTypeIn(BaseModel):
    name: Name
    price: Money
    capacity: int = Field(ge=1, le=20)
    description: Text = ""


class RoomTypeOut(Out):
    id: int
    name: str
    price: int
    capacity: int
    description: str


class RoomIn(BaseModel):
    number: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=10)]
    floor: int = Field(ge=0, le=100)
    room_type_id: int


class ConditionIn(BaseModel):
    condition: Literal["ready", "cleaning", "maintenance"]


class RoomOut(Out):
    id: int
    number: str
    floor: int
    condition: str
    room_type: RoomTypeOut


class RoomStatusOut(RoomOut):
    status: str  # ready | cleaning | maintenance | occupied | reserved
    guest: str | None
    booking_id: int | None


# ----- Đặt phòng, hóa đơn -----
class BookingIn(BaseModel):
    customer_id: int
    room_id: int
    check_in: date
    check_out: date
    guests: int = Field(ge=1)
    check_in_now: bool = False  # khách vãng lai nhận phòng ngay


class CheckOutIn(BaseModel):
    payment_method: Literal["cash", "transfer", "card"]


class BillOut(BaseModel):
    nights: int
    total: int


class InvoiceInfo(Out, BillOut):
    id: int
    payment_method: str
    paid_at: datetime
    created_by: UserOut


class BookingOut(Out):
    id: int
    check_in: date
    check_out: date
    guests: int
    price_per_night: int
    status: str
    customer: CustomerOut
    room: RoomOut
    invoice: InvoiceInfo | None


class InvoiceOut(InvoiceInfo):
    booking: BookingOut
