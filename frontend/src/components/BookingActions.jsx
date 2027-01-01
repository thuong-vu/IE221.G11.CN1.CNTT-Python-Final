import { useState } from "react";
import { Link, useNavigate } from "react-router";

import { api, useApi } from "../api";
import { date, money, PAYMENTS } from "../format";
import { ErrorText, FormModal } from "./ui";

// Các nút Nhận phòng / Hủy / Trả phòng, dùng ở trang Tổng quan và Đặt phòng
export default function BookingActions({ booking, onDone }) {
  const [action, setAction] = useState(null);
  const close = () => setAction(null);

  async function submit() {
    await api(`/bookings/${booking.id}/${action}`, "POST");
    close();
    onDone();
  }

  const info = (
    <p>
      Phòng <b>{booking.room.number}</b>, khách <b>{booking.customer.full_name}</b>, từ{" "}
      {date(booking.check_in)} đến {date(booking.check_out)}.
    </p>
  );

  return (
    <div className="flex flex-wrap gap-2">
      {booking.status === "booked" && (
        <>
          <button className="btn btn-primary" onClick={() => setAction("check-in")}>
            Nhận phòng
          </button>
          <button className="btn btn-danger-light" onClick={() => setAction("cancel")}>
            Hủy
          </button>
        </>
      )}
      {booking.status === "checked_in" && (
        <button className="btn btn-primary" onClick={() => setAction("check-out")}>
          Trả phòng
        </button>
      )}
      {booking.invoice && (
        <Link className="btn btn-light" to={`/invoices/${booking.invoice.id}`}>
          Hóa đơn
        </Link>
      )}

      {action === "check-in" && (
        <FormModal title="Nhận phòng" submitLabel="Xác nhận nhận phòng" onClose={close} onSubmit={submit}>
          {info}
        </FormModal>
      )}
      {action === "cancel" && (
        <FormModal title="Hủy đặt phòng" submitLabel="Hủy đặt phòng" danger onClose={close} onSubmit={submit}>
          {info}
        </FormModal>
      )}
      {action === "check-out" && <CheckOutModal booking={booking} info={info} onClose={close} />}
    </div>
  );
}

function CheckOutModal({ booking, info, onClose }) {
  const navigate = useNavigate();
  const { data: bill, error } = useApi(`/bookings/${booking.id}/bill`);

  async function submit(values) {
    const invoice = await api(`/bookings/${booking.id}/check-out`, "POST", values);
    navigate(`/invoices/${invoice.id}`);
  }

  return (
    <FormModal
      title="Trả phòng"
      submitLabel="Thu tiền và lập hóa đơn"
      fields={[{ name: "payment_method", label: "Hình thức thanh toán", options: PAYMENTS }]}
      onClose={onClose}
      onSubmit={submit}
    >
      {info}
      <ErrorText>{error}</ErrorText>
      <div className="rounded-lg bg-soft p-4" aria-live="polite">
        {bill ? (
          <>
            <p className="text-sm text-muted">
              {bill.nights} đêm × {money(booking.price_per_night)}
            </p>
            <p className="text-2xl font-bold tabular-nums">{money(bill.total)}</p>
          </>
        ) : (
          "Đang tính tiền..."
        )}
      </div>
    </FormModal>
  );
}
