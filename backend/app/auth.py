"""Mật khẩu, JWT và kiểm tra quyền."""

import os
import secrets
from datetime import timedelta
from typing import Annotated

import jwt
from fastapi import Cookie, Depends, HTTPException
from pwdlib import PasswordHash
from sqlalchemy.orm import Session

from .database import get_db, now
from .models import User

# Không cấu hình SECRET_KEY thì sinh ngẫu nhiên: khởi động lại server sẽ phải đăng nhập lại
SECRET_KEY = os.environ.get("SECRET_KEY") or secrets.token_hex(32)
ALGORITHM = "HS256"
TOKEN_HOURS = 8

password_hash = PasswordHash.recommended()
DB = Annotated[Session, Depends(get_db)]


def create_token(user: User) -> str:
    payload = {"sub": str(user.id), "exp": now() + timedelta(hours=TOKEN_HOURS)}
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def get_current_user(db: DB, token: Annotated[str | None, Cookie()] = None) -> User:
    try:
        payload = jwt.decode(token or "", SECRET_KEY, algorithms=[ALGORITHM])
    except jwt.InvalidTokenError:
        raise HTTPException(401, "Vui lòng đăng nhập")
    user = db.get(User, int(payload["sub"]))
    # Đọc lại từ database nên khóa tài khoản có hiệu lực ngay
    if user is None or user.status != "active":
        raise HTTPException(401, "Tài khoản không còn hoạt động")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


def require_admin(user: CurrentUser) -> User:
    if user.role != "admin":
        raise HTTPException(403, "Chỉ quản trị viên được dùng chức năng này")
    return user


AdminUser = Annotated[User, Depends(require_admin)]
