import { PlusIcon } from "@phosphor-icons/react";
import { useState } from "react";

import { api, useApi } from "../api";
import { FormModal, PageHeader, Table } from "../components/ui";
import { money } from "../format";

const fields = [
  { name: "name", label: "Tên loại phòng" },
  { name: "price", label: "Giá mỗi đêm (VND)", type: "number", min: 0 },
  { name: "capacity", label: "Số khách tối đa", type: "number", min: 1, max: 20 },
  { name: "description", label: "Mô tả", optional: true },
];

export default function RoomTypes({ isAdmin }) {
  const { data, error, reload } = useApi("/room-types");
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  async function save(values) {
    if (editing.id) await api("/room-types/" + editing.id, "PUT", values);
    else await api("/room-types", "POST", values);
    setEditing(null);
    reload();
  }

  async function remove() {
    await api("/room-types/" + deleting.id, "DELETE");
    setDeleting(null);
    reload();
  }

  return (
    <>
      <PageHeader title="Loại phòng">
        {isAdmin && (
          <button className="btn btn-primary" onClick={() => setEditing({})}>
            <PlusIcon size={18} aria-hidden="true" />
            Thêm loại phòng
          </button>
        )}
      </PageHeader>
      <Table
        rows={data}
        error={error}
        columns={[
          { title: "Tên", render: (t) => <b>{t.name}</b> },
          { title: "Mô tả", render: (t) => t.description },
          { title: "Tối đa", render: (t) => t.capacity + " khách" },
          { title: "Giá/đêm", right: true, render: (t) => money(t.price) },
          ...(isAdmin
            ? [
                {
                  title: "Thao tác",
                  render: (t) => (
                    <div className="flex gap-2">
                      <button className="btn btn-light" onClick={() => setEditing(t)}>
                        Sửa
                      </button>
                      <button className="btn btn-danger-light" onClick={() => setDeleting(t)}>
                        Xóa
                      </button>
                    </div>
                  ),
                },
              ]
            : []),
        ]}
      />
      {editing && (
        <FormModal
          title={editing.id ? "Sửa loại phòng" : "Thêm loại phòng"}
          fields={fields}
          initial={editing}
          onClose={() => setEditing(null)}
          onSubmit={save}
        >
          {editing.id && (
            <p className="text-sm text-muted">Giá mới chỉ áp dụng cho lượt đặt sau này.</p>
          )}
        </FormModal>
      )}
      {deleting && (
        <FormModal title="Xóa loại phòng" submitLabel="Xóa loại phòng" danger onClose={() => setDeleting(null)} onSubmit={remove}>
          <p>
            Xóa loại phòng <b>{deleting.name}</b>? Không thể hoàn tác.
          </p>
        </FormModal>
      )}
    </>
  );
}
