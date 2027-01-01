from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta

import pytest

from app.database import SessionLocal, today
from app.models import Booking


def day(offset):
    return str(today() + timedelta(days=offset))


def book(client, hotel, start, end, **extra):
    data = {
        "customer_id": hotel["customer_id"],
        "room_id": hotel["room_id"],
        "check_in": day(start),
        "check_out": day(end),
        "guests": 1,
        **extra,
    }
    return client.post("/api/bookings", json=data)


def move_dates(booking_id, start, end):
    """Dời ngày trong database để giả lập khách đã ở từ trước."""
    with SessionLocal() as db:
        booking = db.get(Booking, booking_id)
        booking.check_in = today() + timedelta(days=start)
        booking.check_out = today() + timedelta(days=end)
        db.commit()


def available(client, start, end, guests=1):
    params = {"check_in": day(start), "check_out": day(end), "guests": guests}
    return len(client.get("/api/rooms/available", params=params).json())


# ----- Phòng trống, trùng phòng -----
@pytest.mark.parametrize(
    ("start", "end", "free"),
    [
        (1, 5, True),  # trả đúng ngày khách sau nhận
        (8, 9, True),  # nhận đúng ngày khách trước trả
        (4, 6, False),  # giao phần đầu
        (7, 9, False),  # giao phần cuối
        (6, 7, False),  # nằm bên trong
        (4, 9, False),  # bao trùm
    ],
)
def test_date_overlap(admin, hotel, start, end, free):
    assert book(admin, hotel, 5, 8).status_code == 201
    assert available(admin, start, end) == (1 if free else 0)
    assert book(admin, hotel, start, end).status_code == (201 if free else 409)


def test_same_room_booked_at_the_same_time(admin, hotel):
    with ThreadPoolExecutor(5) as pool:
        codes = list(pool.map(lambda _: book(admin, hotel, 1, 3).status_code, range(5)))
    assert sorted(codes) == [201, 409, 409, 409, 409]


def test_cancel_frees_the_room(admin, hotel):
    booking_id = book(admin, hotel, 1, 3).json()["id"]
    assert admin.post(f"/api/bookings/{booking_id}/cancel").status_code == 200
    assert available(admin, 1, 3) == 1


def test_invalid_bookings(admin, hotel):
    assert book(admin, hotel, -1, 2).status_code == 400
    assert book(admin, hotel, 2, 2).status_code == 400
    assert book(admin, hotel, 1, 2, guests=3).status_code == 400
    assert available(admin, 1, 2, guests=3) == 0


def test_overdue_guest_keeps_room_busy(admin, hotel):
    booking_id = book(admin, hotel, 0, 1, check_in_now=True).json()["id"]
    move_dates(booking_id, -3, -1)
    assert available(admin, 0, 1) == 0
    assert available(admin, 1, 2) == 1


# ----- Check-in, check-out, hóa đơn -----
def test_full_stay(admin, hotel):
    booking_id = book(admin, hotel, 0, 2).json()["id"]
    url = f"/api/bookings/{booking_id}"
    assert admin.post(f"{url}/check-in").json()["status"] == "checked_in"
    assert admin.get("/api/rooms").json()[0]["status"] == "occupied"

    # Đổi giá sau khi đặt không ảnh hưởng hóa đơn
    new_type = {"name": "Standard", "price": 900_000, "capacity": 2}
    admin.put(f"/api/room-types/{hotel['type_id']}", json=new_type)
    move_dates(booking_id, -3, -1)  # ở 3 đêm, quá hạn 1 đêm
    assert admin.get(f"{url}/bill").json()["total"] == 1_500_000
    invoice = admin.post(f"{url}/check-out", json={"payment_method": "cash"}).json()
    assert (invoice["nights"], invoice["total"]) == (3, 1_500_000)
    assert admin.get("/api/rooms").json()[0]["status"] == "cleaning"
    assert admin.post(f"{url}/check-out", json={"payment_method": "cash"}).status_code == 409

    params = {"date_from": day(0), "date_to": day(0), "group": "month"}
    stats = admin.get("/api/stats/revenue", params=params).json()
    assert stats["total"] == 1_500_000
    assert stats["by_period"] == [{"label": day(0)[:7], "total": 1_500_000}]
    assert stats["by_room_type"] == [{"label": "Standard", "total": 1_500_000}]


def test_same_day_checkout_costs_one_night(admin, hotel):
    booking_id = book(admin, hotel, 0, 3, check_in_now=True).json()["id"]
    assert admin.get(f"/api/bookings/{booking_id}/bill").json()["total"] == 500_000


def test_check_in_rules(admin, hotel):
    future = book(admin, hotel, 2, 3).json()["id"]
    assert admin.post(f"/api/bookings/{future}/check-in").status_code == 409
    admin.put(f"/api/rooms/{hotel['room_id']}/condition", json={"condition": "cleaning"})
    assert book(admin, hotel, 0, 1, check_in_now=True).status_code == 409