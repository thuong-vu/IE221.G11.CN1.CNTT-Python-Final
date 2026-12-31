def test_cannot_delete_data_in_use(admin, hotel):
    assert admin.delete(f"/api/room-types/{hotel['type_id']}").status_code == 409
