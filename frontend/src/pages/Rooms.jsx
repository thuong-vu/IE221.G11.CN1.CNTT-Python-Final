import { PlusIcon } from "@phosphor-icons/react";
import { useState } from "react";

import { api, useApi } from "../api";
import { Badge, ErrorText, FormModal, PageHeader, Table } from "../components/ui";
import { money, ROOM_STATUS } from "../format";

export default function Rooms({ isAdmin }) {
  const { data: rooms, error, reload } = useApi("/rooms");
  const { data: types } = useApi("/room-types");
  const [status, setStatus] = useState("");
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [actionError, setActionError] = useState("");

  async function save(values) {
    if (editing.id) await api("/rooms/" + editing.id, "PUT", values);
    else await api("/rooms", "POST", values);
    setEditing(null);
    reload();
  }

  async function remove() {
    await api("/rooms/" + deleting.id, "DELETE");
    setDeleting(null);
    reload();
  }

  async function changeCondition(room, condition) {
    setActionError("");
    try {
      await api(`/rooms/${room.id}/condition`, "PUT", { condition });
    } catch (e) {
      setActionError(e.message);
    }
    reload();
  }

  return (
    <>
      <PageHeader title="Phòng">
        {isAdmin && (
          <button className="btn btn-primary" onClick={() => setEditing({})}>
            <PlusIcon size={18} aria-hidden="true" />
            Thêm phòng
          </button>
        )}
      </PageHeader>
      <label className="mb-4 block w-56 text-sm font-semibold">
        Trạng thái hôm nay
        <select className="input mt-1 font-normal" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Tất cả</option>
          {Object.entries(ROOM_STATUS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <ErrorText>{actionError}</ErrorText>
      <Table
        rows={rooms?.filter((room) => !status || room.status === status)}
        error={error}
        columns={[
          { title: "Phòng", render: (r) => <b>{r.number}</b> },
          { title: "Tầng", render: (r) => r.floor },
          { title: "Loại phòng", render: (r) => r.room_type.name },
          { title: "Giá/đêm", right: true, render: (r) => money(r.room_type.price) },
          { title: "Trạng thái", render: (r) => <Badge status={r.status} labels={ROOM_STATUS} /> },
          { title: "Khách", render: (r) => r.guest ?? "-" },
          {
            title: "Tình trạng phòng",
            render: (r) =>
              r.status === "occupied" ? (
                "-"
              ) : (
                <select
                  aria-label={"Tình trạng phòng " + r.number}
                  className="input w-36"
                  value={r.condition}
                  onChange={(e) => changeCondition(r, e.target.value)}
                >
                  <option value="ready">Sẵn sàng</option>
                  <option value="cleaning">Đang dọn</option>
                  <option value="maintenance">Bảo trì</option>
                </select>
              ),
          },
          ...(isAdmin
            ? [
                {
                  title: "Thao tác",
                  render: (r) => (
                    <div className="flex gap-2">
                      <button className="btn btn-light" onClick={() => setEditing(r)}>
                        Sửa
                      </button>
                      <button className="btn btn-danger-light" onClick={() => setDeleting(r)}>
                        Xóa
                      </button>
                    </div>
                  ),
                },
              ]
            : []),
        ]}
      />
      {editing && types && (
        <FormModal
          title={editing.id ? "Sửa phòng " + editing.number : "Thêm phòng"}
          fields={[
            { name: "number", label: "Số phòng", maxLength: 10 },
            { name: "floor", label: "Tầng", type: "number", min: 0, max: 100 },
            {
              name: "room_type_id",
              label: "Loại phòng",
              options: Object.fromEntries(types.map((type) => [type.id, type.name])),
            },
          ]}
          initial={{ ...editing, room_type_id: editing.room_type?.id }}
          onClose={() => setEditing(null)}
          onSubmit={save}
        />
      )}
      {deleting && (
        <FormModal title="Xóa phòng" submitLabel="Xóa phòng" danger onClose={() => setDeleting(null)} onSubmit={remove}>
          <p>
            Xóa phòng <b>{deleting.number}</b>? Không thể hoàn tác.
          </p>
        </FormModal>
      )}
    </>
  );
}
