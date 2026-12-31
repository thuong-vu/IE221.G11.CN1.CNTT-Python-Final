import os
from datetime import date, datetime
from zoneinfo import ZoneInfo

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

TIMEZONE = "Asia/Ho_Chi_Minh"

# Đặt múi giờ cho kết nối để thống kê theo ngày đúng giờ Việt Nam
engine = create_engine(
    os.environ["DATABASE_URL"],
    connect_args={"options": f"-c timezone={TIMEZONE}"},
)
SessionLocal = sessionmaker(engine)


class Base(DeclarativeBase):
    pass


def get_db():
    with SessionLocal() as db:
        yield db


def now() -> datetime:
    return datetime.now(ZoneInfo(TIMEZONE))


def today() -> date:
    return now().date()
