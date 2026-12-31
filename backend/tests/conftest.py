"""Chạy test trên database riêng (hotel_test) để không đụng vào dữ liệu thật."""

import os

import psycopg
import pytest
from sqlalchemy.engine import make_url

url = make_url(os.environ["DATABASE_URL"])
with psycopg.connect(
    host=url.host, user=url.username, password=url.password, dbname="postgres", autocommit=True
) as connection:
    connection.execute("DROP DATABASE IF EXISTS hotel_test")
    connection.execute("CREATE DATABASE hotel_test")
os.environ.update(
    DATABASE_URL=url.set(database="hotel_test").render_as_string(hide_password=False),
    ADMIN_USERNAME="admin",
    ADMIN_PASSWORD="admin-test-pass",
    SEED_DEMO="0",
)

from fastapi.testclient import TestClient  # noqa: E402

from app.database import Base, engine  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture
def anonymous():
    Base.metadata.drop_all(engine)
    with TestClient(app) as client:
        yield client


@pytest.fixture
def admin(anonymous):
    data = {"username": "admin", "password": "admin-test-pass"}
    assert anonymous.post("/api/auth/login", json=data).status_code == 200
    return anonymous


@pytest.fixture
def hotel(admin):
    """Một phòng 500k/đêm ở tối đa 2 người và một khách."""
    type_id = admin.post(
        "/api/room-types", json={"name": "Standard", "price": 500_000, "capacity": 2}
    ).json()["id"]
    room = admin.post("/api/rooms", json={"number": "101", "floor": 1, "room_type_id": type_id})
    customer = admin.post(
        "/api/customers",
        json={"full_name": "Khách A", "phone": "0901234567", "id_number": "079000000001"},
    )
    return {"type_id": type_id, "room_id": room.json()["id"], "customer_id": customer.json()["id"]}
