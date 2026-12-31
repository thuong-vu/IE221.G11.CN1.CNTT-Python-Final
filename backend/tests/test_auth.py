from datetime import timedelta

import pytest

from app.database import today

STAFF = {
    "username": "letan",
    "password": "matkhau123",
    "full_name": "Lễ Tân",
    "phone": "0901111222",
}


def day(offset):
    return str(today() + timedelta(days=offset))



# ----- Tài khoản và phân quyền -----
def test_register_needs_approval_and_cannot_choose_role(anonymous):
    response = anonymous.post(
        "/api/auth/register", json={**STAFF, "role": "admin", "status": "active"}
    )
    assert response.status_code == 201
    assert (response.json()["role"], response.json()["status"]) == ("receptionist", "pending")
    assert "password_hash" not in response.json()
    assert anonymous.post("/api/auth/login", json=STAFF).status_code == 403
    assert anonymous.post("/api/auth/register", json=STAFF).status_code == 409


def test_receptionist_is_blocked_from_admin_api(admin):
    admin.post("/api/users", json={**STAFF, "role": "receptionist"})
    admin.post("/api/auth/login", json=STAFF)
    assert admin.get("/api/rooms").status_code == 200
    params = {"date_from": day(0), "date_to": day(0)}
    assert admin.get("/api/stats/revenue", params=params).status_code == 403
    assert admin.get("/api/users").status_code == 403
    room_type = {"name": "X", "price": 1, "capacity": 1}
    assert admin.post("/api/room-types", json=room_type).status_code == 403


def test_locked_user_loses_access_immediately(admin):
    admin_cookie = admin.cookies["token"]
    user = admin.post("/api/users", json={**STAFF, "role": "receptionist"}).json()
    admin.post("/api/auth/login", json=STAFF)
    staff_cookie = admin.cookies["token"]
    admin.cookies.set("token", admin_cookie, domain="testserver.local", path="/")
    assert admin.put(f"/api/users/{user['id']}", json={**user, "status": "locked"}).status_code == 200
    admin.cookies.set("token", staff_cookie, domain="testserver.local", path="/")
    assert admin.get("/api/rooms").status_code == 401


def test_admin_cannot_lock_self(admin):
    me = admin.get("/api/auth/me").json()
    assert admin.put(f"/api/users/{me['id']}", json={**me, "status": "locked"}).status_code == 400


@pytest.mark.parametrize(
    "path", ["rooms", "customers", "bookings", "invoices", "users", "dashboard"]
)
def test_login_required(anonymous, path):
    assert anonymous.get(f"/api/{path}").status_code == 401

