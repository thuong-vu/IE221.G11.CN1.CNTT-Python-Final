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


