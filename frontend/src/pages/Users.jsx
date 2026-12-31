import { PlusIcon } from "@phosphor-icons/react";
import { useState } from "react";

import { api, useApi } from "../api";
import { Badge, ErrorText, FormModal, PageHeader, Table } from "../components/ui";
import { ROLES, USER_STATUS } from "../format";

export default function Users({ me }) {
  const { data, error, reload } = useApi("/users");
  const [editing, setEditing] = useState(null);
  const [actionError, setActionError] = useState("");

  async function save(values) {
    if (editing.id) await api("/users/" + editing.id, "PUT", values);
    else await api("/users", "POST", values);
    setEditing(null);
    reload();
  }

  async function changeStatus(user, status) {
    setActionError("");
    try {
      await api("/users/" + user.id, "PUT", { ...user, status });
    } catch (e) {
      setActionError(e.message);
    }
    reload();
  }

  const fields = [
    { name: "full_name", label: "Họ tên" },
    { name: "phone", label: "Số điện thoại", type: "tel" },
    { name: "role", label: "Vai trò", options: ROLES },
    ...(editing?.id
      ? [{ name: "status", label: "Trạng thái", options: USER_STATUS }]
      : [{ name: "username", label: "Tên đăng nhập", hint: "3-30 ký tự, không dấu, không khoảng trắng", autoComplete: "off" }]),
    {
      name: "password",
      label: editing?.id ? "Mật khẩu mới" : "Mật khẩu",
      type: "password",
      minLength: 8,
      hint: editing?.id ? "Để trống nếu không đổi" : "Ít nhất 8 ký tự",
      optional: Boolean(editing?.id),
      autoComplete: "new-password",
    },
  ];

  return (
    <>
      <PageHeader title="Nhân viên">
        <button className="btn btn-primary" onClick={() => setEditing({ role: "receptionist" })}>
          <PlusIcon size={18} aria-hidden="true" />
          Thêm nhân viên
        </button>
      </PageHeader>
      <ErrorText>{actionError}</ErrorText>
      <Table
        rows={data}
        error={error}
        columns={[
          { title: "Họ tên", render: (u) => <b>{u.full_name}</b> },
          { title: "Tên đăng nhập", render: (u) => u.username },
          { title: "Điện thoại", render: (u) => u.phone },
          { title: "Vai trò", render: (u) => ROLES[u.role] },
          { title: "Trạng thái", render: (u) => <Badge status={u.status} labels={USER_STATUS} /> },
          {
            title: "Thao tác",
            render: (u) => (
              <div className="flex gap-2">
                {u.status === "pending" && (
                  <button className="btn btn-primary" onClick={() => changeStatus(u, "active")}>
                    Duyệt
                  </button>
                )}
                <button className="btn btn-light" onClick={() => setEditing(u)}>
                  Sửa
                </button>
                {u.status === "active" && u.id !== me.id && (
                  <button className="btn btn-danger-light" onClick={() => changeStatus(u, "locked")}>
                    Khóa
                  </button>
                )}
                {u.status === "locked" && (
                  <button className="btn btn-light" onClick={() => changeStatus(u, "active")}>
                    Mở khóa
                  </button>
                )}
              </div>
            ),
          },
        ]}
      />
      {editing && (
        <FormModal
          title={editing.id ? "Sửa nhân viên" : "Thêm nhân viên"}
          fields={fields}
          initial={editing}
          onClose={() => setEditing(null)}
          onSubmit={save}
        />
      )}
    </>
  );
}
