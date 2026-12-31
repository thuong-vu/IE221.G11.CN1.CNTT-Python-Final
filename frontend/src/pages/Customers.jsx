import { PlusIcon } from "@phosphor-icons/react";
import { useState } from "react";

import { api, useApi } from "../api";
import { Badge, FormModal, Modal, PageHeader, Table } from "../components/ui";
import { BOOKING_STATUS, date, money } from "../format";

export const customerFields = [
  { name: "full_name", label: "Họ tên" },
  { name: "phone", label: "Số điện thoại", type: "tel" },
  { name: "id_number", label: "CCCD/Hộ chiếu" },
  { name: "address", label: "Địa chỉ", optional: true },
];

export default function Customers() {
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null); // {} là thêm mới, có id là sửa
  const [viewing, setViewing] = useState(null);
  const { data, error, reload } = useApi("/customers?search=" + encodeURIComponent(search));

  async function save(values) {
    if (editing.id) await api("/customers/" + editing.id, "PUT", values);
    else await api("/customers", "POST", values);
    setEditing(null);
    reload();
  }

  return (
    <>
      <PageHeader title="Khách">
        <button className="btn btn-primary" onClick={() => setEditing({})}>
          <PlusIcon size={18} aria-hidden="true" />
          Thêm khách
        </button>
      </PageHeader>
      <label className="mb-4 block max-w-md text-sm font-semibold">
        Tìm theo tên, số điện thoại hoặc CCCD
        <input
          type="search"
          className="input mt-1 font-normal"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
      <Table
        rows={data}
        error={error}
        empty="Không tìm thấy khách nào"
        columns={[
          { title: "Họ tên", render: (c) => <b>{c.full_name}</b> },
          { title: "Điện thoại", render: (c) => c.phone },
          { title: "CCCD/Hộ chiếu", render: (c) => c.id_number },
          { title: "Địa chỉ", render: (c) => c.address },
          {
            title: "Thao tác",
            render: (c) => (
              <div className="flex gap-2">
                <button className="btn btn-light" onClick={() => setEditing(c)}>
                  Sửa
                </button>
                <button className="btn btn-light" onClick={() => setViewing(c)}>
                  Lịch sử
                </button>
              </div>
            ),
          },
        ]}
      />
      {editing && (
        <FormModal
          title={editing.id ? "Sửa thông tin khách" : "Thêm khách"}
          fields={customerFields}
          initial={editing}
          onClose={() => setEditing(null)}
          onSubmit={save}
        />
      )}
      {viewing && <History customer={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}

function History({ customer, onClose }) {
  const { data, error } = useApi(`/customers/${customer.id}/bookings`);
  return (
    <Modal title={"Lịch sử lưu trú: " + customer.full_name} onClose={onClose}>
      <Table
        rows={data}
        error={error}
        empty="Khách chưa đặt phòng lần nào"
        columns={[
          { title: "Phòng", render: (b) => b.room.number },
          { title: "Ngày nhận", render: (b) => date(b.check_in) },
          { title: "Ngày trả", render: (b) => date(b.check_out) },
          { title: "Trạng thái", render: (b) => <Badge status={b.status} labels={BOOKING_STATUS} /> },
          { title: "Đã trả", right: true, render: (b) => (b.invoice ? money(b.invoice.total) : "-") },
        ]}
      />
    </Modal>
  );
}
