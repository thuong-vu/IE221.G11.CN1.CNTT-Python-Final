import { useState } from "react";
import { useNavigate } from "react-router";

import { api, useApi } from "../api";
import { Badge, ErrorText, Field, Form, FormModal, Modal, PageHeader, Table } from "../components/ui";
import { addDays, countNights, date, money, ROOM_STATUS, today } from "../format";
import { customerFields } from "./Customers";

export default function NewBooking() {
  const [search, setSearch] = useState({ check_in: today(), check_out: addDays(today(), 1), guests: 1 });
  const [room, setRoom] = useState(null);
  const valid = search.check_in >= today() && search.check_out > search.check_in && search.guests >= 1;
  const change = (event) => setSearch({ ...search, [event.target.name]: event.target.value });

  return (
    <>
      <PageHeader title="Tìm phòng trống" />
      <div className="card mb-6 grid gap-4 p-4 sm:grid-cols-3">
        <Field label="Ngày nhận" name="check_in" type="date" min={today()} value={search.check_in} onChange={change} />
        <Field
          label="Ngày trả"
          name="check_out"
          type="date"
          min={search.check_in && addDays(search.check_in, 1)}
          value={search.check_out}
          onChange={change}
        />
        <Field label="Số khách" name="guests" type="number" min="1" value={search.guests} onChange={change} />
      </div>
      {valid ? (
        <Results search={search} onSelect={setRoom} />
      ) : (
        <ErrorText>Ngày nhận phải từ hôm nay, ngày trả phải sau ngày nhận và có ít nhất 1 khách.</ErrorText>
      )}
      {room && <BookingModal room={room} search={search} onClose={() => setRoom(null)} />}
    </>
  );
}

function Results({ search, onSelect }) {
  const { data, error } = useApi("/rooms/available?" + new URLSearchParams(search));
  const nights = countNights(search.check_in, search.check_out);
  return (
    <Table
      rows={data}
      error={error}
      empty="Không còn phòng phù hợp, hãy thử ngày khác hoặc giảm số khách"
      columns={[
        { title: "Phòng", render: (r) => <b>{r.number}</b> },
        { title: "Loại phòng", render: (r) => r.room_type.name },
        { title: "Tối đa", render: (r) => r.room_type.capacity + " khách" },
        { title: "Hiện tại", render: (r) => <Badge status={r.condition} labels={ROOM_STATUS} /> },
        { title: "Giá/đêm", right: true, render: (r) => money(r.room_type.price) },
        { title: `Tổng ${nights} đêm`, right: true, render: (r) => money(r.room_type.price * nights) },
        {
          title: "Thao tác",
          render: (r) => (
            <button className="btn btn-primary" onClick={() => onSelect(r)}>
              Chọn
            </button>
          ),
        },
      ]}
    />
  );
}

function BookingModal({ room, search, onClose }) {
  const navigate = useNavigate();
  const { data: customers, error, reload } = useApi("/customers");
  const [adding, setAdding] = useState(false);
  const [customerId, setCustomerId] = useState("");
  const [checkInNow, setCheckInNow] = useState(false);
  const canCheckIn = search.check_in === today() && room.condition === "ready";

  async function addCustomer(values) {
    const customer = await api("/customers", "POST", values);
    reload();
    setCustomerId(String(customer.id));
    setAdding(false);
  }

  async function submit() {
    await api("/bookings", "POST", {
      ...search,
      room_id: room.id,
      customer_id: customerId,
      check_in_now: checkInNow,
    });
    navigate("/bookings");
  }

  if (adding) {
    return (
      <FormModal
        key="customer"
        title="Thêm khách mới"
        fields={customerFields}
        onClose={() => setAdding(false)}
        onSubmit={addCustomer}
      />
    );
  }
  return (
    <Modal key="booking" title={"Đặt phòng " + room.number} onClose={onClose}>
      <Form submitLabel={checkInNow ? "Nhận phòng ngay" : "Đặt phòng"} onSubmit={submit}>
        <p>
          {room.room_type.name}, từ {date(search.check_in)} đến {date(search.check_out)}, {search.guests} khách.
        </p>
        <ErrorText>{error}</ErrorText>
        <Field
          label="Khách"
          value={customerId}
          onChange={(e) => setCustomerId(e.target.value)}
          placeholder="-- Chọn khách --"
          options={Object.fromEntries(
            (customers ?? []).map((c) => [c.id, `${c.full_name} - ${c.phone} - ${c.id_number}`]),
          )}
        />
        <button type="button" className="btn btn-light" onClick={() => setAdding(true)}>
          Thêm khách mới
        </button>
        {canCheckIn && (
          <label className="flex min-h-11 items-center gap-3">
            <input
              type="checkbox"
              className="size-5"
              checked={checkInNow}
              onChange={(e) => setCheckInNow(e.target.checked)}
            />
            Khách nhận phòng ngay
          </label>
        )}
      </Form>
    </Modal>
  );
}
