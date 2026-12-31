"""Đăng ký, đăng nhập và quản lý nhân viên."""

from fastapi import APIRouter, HTTPException, Response
from sqlalchemy import select

from .. import crud
from ..auth import DB, TOKEN_HOURS, AdminUser, CurrentUser, create_token, password_hash
from ..models import User
from ..schemas import LoginIn, RegisterIn, UserCreate, UserOut, UserUpdate

router = APIRouter()


@router.post("/auth/register", status_code=201, response_model=UserOut, tags=["Tài khoản"])
def register(data: RegisterIn, db: DB):
    """Người đăng ký luôn là lễ tân và phải chờ quản trị viên duyệt."""
    values = data.model_dump(exclude={"password"})
    return crud.create(db, User, {**values, "password_hash": password_hash.hash(data.password)})


@router.post("/auth/login", response_model=UserOut, tags=["Tài khoản"])
def login(data: LoginIn, db: DB, response: Response):
    user = db.scalar(select(User).where(User.username == data.username.strip().lower()))
    if user is None or not password_hash.verify(data.password, user.password_hash):
        raise HTTPException(401, "Sai tên đăng nhập hoặc mật khẩu")
    if user.status == "pending":
        raise HTTPException(403, "Tài khoản đang chờ quản trị viên duyệt")
    if user.status == "locked":
        raise HTTPException(403, "Tài khoản đã bị khóa")
    # httponly: JavaScript không đọc được token
    response.set_cookie(
        "token", create_token(user), max_age=TOKEN_HOURS * 3600, httponly=True, samesite="lax"
    )
    return user


@router.post("/auth/logout", status_code=204, tags=["Tài khoản"])
def logout(response: Response):
    response.delete_cookie("token")


@router.get("/auth/me", response_model=UserOut, tags=["Tài khoản"])
def me(user: CurrentUser):
    return user


@router.get("/users", response_model=list[UserOut], tags=["Nhân viên"])
def list_users(db: DB, admin: AdminUser):
    return db.scalars(select(User).order_by(User.id)).all()


@router.post("/users", status_code=201, response_model=UserOut, tags=["Nhân viên"])
def create_user(data: UserCreate, db: DB, admin: AdminUser):
    values = data.model_dump(exclude={"password"})
    values.update(password_hash=password_hash.hash(data.password), status="active")
    return crud.create(db, User, values)


@router.put("/users/{user_id}", response_model=UserOut, tags=["Nhân viên"])
def update_user(user_id: int, data: UserUpdate, db: DB, admin: AdminUser):
    if user_id == admin.id and (data.role != "admin" or data.status != "active"):
        raise HTTPException(400, "Không thể tự khóa hoặc tự hạ quyền của chính mình")
    values = data.model_dump(exclude={"password"})
    if data.password:
        values["password_hash"] = password_hash.hash(data.password)
    return crud.update(db, User, user_id, values)
