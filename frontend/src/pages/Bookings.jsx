import { PlusIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { Link } from "react-router";

import { useApi } from "../api";
import BookingActions from "../components/BookingActions";
import { Badge, PageHeader, Table } from "../components/ui";
import { BOOKING_STATUS, date, money } from "../format";

export default function Bookings() {
  const [status, setStatus] = useState("");
  const { data, error, reload } = useApi("/bookings" + (status && "?status=" + status));

  return (
    <>
      <PageHeader title="Đặt phòng">
        <Link to="/search" className="btn btn-primary">
          <PlusIcon size={18} aria-hidden="true" />
          Đặt phòng mới
        </Link>
      </PageHeader>
      <label className="mb-4 block w-56 text-sm font-semibold">
        Trạng thái
        <select className="input mt-1 font-normal" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Tất cả</option>
          {Object.entries(BOOKING_STATUS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <Table
        rows={data}
        error={error}
        columns={[
          { title: "Mã", render: (b) => "#" + b.id },
          { title: "Phòng", render: (b) => <b>{b.room.number}</b> },
          { title: "Khách", render: (b) => b.customer.full_name },
          { title: "Ngày nhận", render: (b) => date(b.check_in) },
          { title: "Ngày trả", render: (b) => date(b.check_out) },
          { title: "Giá/đêm", right: true, render: (b) => money(b.price_per_night) },
          { title: "Trạng thái", render: (b) => <Badge status={b.status} labels={BOOKING_STATUS} /> },
          { title: "Thao tác", render: (b) => <BookingActions booking={b} onDone={reload} /> },
        ]}
      />
    </>
  );
}
