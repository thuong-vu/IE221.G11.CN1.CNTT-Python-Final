"""Các thao tác thêm, sửa, xóa giống nhau ở mọi bảng."""

from fastapi import HTTPException


def get_or_404(db, model, item_id: int, message="Không tìm thấy dữ liệu"):
    item = db.get(model, item_id)
    if item is None:
        raise HTTPException(404, message)
    return item


def create(db, model, data: dict):
    item = model(**data)
    db.add(item)
    db.commit()
    return item


def update(db, model, item_id: int, data: dict):
    item = get_or_404(db, model, item_id)
    for key, value in data.items():
        setattr(item, key, value)
    db.commit()
    return item


def delete(db, model, item_id: int):
    db.delete(get_or_404(db, model, item_id))
    db.commit()
