"""Quản lý khách."""

from fastapi import APIRouter
from sqlalchemy import or_, select

from .. import crud
from ..auth import DB, CurrentUser
from ..models import Booking, Customer
from ..schemas import BookingOut, CustomerIn, CustomerOut

router = APIRouter(prefix="/customers", tags=["Khách"])


@router.get("", response_model=list[CustomerOut])
def list_customers(db: DB, user: CurrentUser, search: str = ""):
    query = select(Customer).order_by(Customer.id.desc())
    if search.strip():
        word = search.strip()
        query = query.where(
            or_(
                Customer.full_name.icontains(word, autoescape=True),
                Customer.phone.icontains(word, autoescape=True),
                Customer.id_number.icontains(word, autoescape=True),
            )
        )
    return db.scalars(query).all()


@router.post("", status_code=201, response_model=CustomerOut)
def create_customer(data: CustomerIn, db: DB, user: CurrentUser):
    return crud.create(db, Customer, data.model_dump())


@router.put("/{customer_id}", response_model=CustomerOut)
def update_customer(customer_id: int, data: CustomerIn, db: DB, user: CurrentUser):
    return crud.update(db, Customer, customer_id, data.model_dump())


@router.get("/{customer_id}/bookings", response_model=list[BookingOut])
def customer_history(customer_id: int, db: DB, user: CurrentUser):
    crud.get_or_404(db, Customer, customer_id)
    query = select(Booking).where(Booking.customer_id == customer_id)
    return db.scalars(query.order_by(Booking.check_in.desc())).all()
