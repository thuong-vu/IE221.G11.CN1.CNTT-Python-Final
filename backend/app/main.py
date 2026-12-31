from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError

from .database import Base, SessionLocal, engine
from .routers import bookings, customers, reports, rooms, users
from .seed import seed

FIELD_NAMES = {
    "username": "tên đăng nhập (3-30 ký tự, không dấu, không khoảng trắng)",
    "password": "mật khẩu (8-72 ký tự)",
    "full_name": "họ tên",
    "phone": "số điện thoại (9-15 chữ số)",
    "id_number": "CCCD/hộ chiếu (6-20 chữ số hoặc chữ cái)",
    "name": "tên",
    "price": "giá",
    "capacity": "sức chứa",
    "number": "số phòng",
    "floor": "tầng",
    "guests": "số khách",
    "check_in": "ngày nhận",
    "check_out": "ngày trả",
}


@asynccontextmanager
async def lifespan(app: FastAPI):
    # shortcut: tạo bảng trực tiếp, dùng Alembic khi cần đổi cấu trúc mà giữ dữ liệu
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        seed(db)
    yield


app = FastAPI(
    title="Quản lý khách sạn", lifespan=lifespan, docs_url="/api/docs", openapi_url="/api/openapi.json"
)
for module in (users, customers, rooms, bookings, reports):
    app.include_router(module.router, prefix="/api")


@app.exception_handler(IntegrityError)
def integrity_error(request: Request, error: IntegrityError):
    """Database từ chối: trùng giá trị duy nhất (23505) hoặc đang được bảng khác dùng (23503)."""
    if error.orig.sqlstate == "23505":
        message = "Dữ liệu bị trùng với một mục đã có"
    else:
        message = "Không thể thực hiện vì dữ liệu này đang được sử dụng"
    return JSONResponse({"detail": message}, 409)


@app.exception_handler(RequestValidationError)
def validation_error(request: Request, error: RequestValidationError):
    fields = {str(item["loc"][-1]) for item in error.errors()}
    names = ", ".join(sorted(FIELD_NAMES.get(field, field) for field in fields))
    return JSONResponse({"detail": f"Chưa hợp lệ: {names}"}, 422)
