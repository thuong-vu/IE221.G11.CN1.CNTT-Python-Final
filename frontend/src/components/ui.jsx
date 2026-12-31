import { WarningCircleIcon, XIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";

export function PageHeader({ title, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-bold">{title}</h1>
      <div className="flex flex-wrap gap-2 print:hidden">{children}</div>
    </div>
  );
}

export function ErrorText({ children }) {
  if (!children) return null;
  return (
    <p role="alert" className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-danger">
      <WarningCircleIcon size={20} className="shrink-0" aria-hidden="true" />
      {children}
    </p>
  );
}

const BADGE_COLORS = {
  green: "bg-green-100 text-green-900",
  blue: "bg-blue-100 text-blue-900",
  amber: "bg-amber-100 text-amber-900",
  red: "bg-red-100 text-red-900",
  gray: "bg-soft text-muted",
};
const STATUS_COLORS = {
  ready: "green",
  active: "green",
  occupied: "blue",
  checked_in: "blue",
  reserved: "amber",
  booked: "amber",
  pending: "amber",
  maintenance: "red",
  locked: "red",
};

export function Badge({ status, labels }) {
  const color = BADGE_COLORS[STATUS_COLORS[status] ?? "gray"];
  return (
    <span className={`inline-block rounded-md px-2 py-1 text-xs font-semibold whitespace-nowrap ${color}`}>
      {labels[status]}
    </span>
  );
}

// columns: [{ title, render: (item) => nội dung, right: canh phải cho số tiền }]
export function Table({ columns, rows, error, empty = "Chưa có dữ liệu" }) {
  if (error) return <ErrorText>{error}</ErrorText>;
  if (!rows) return <p className="card p-6 text-muted" role="status">Đang tải...</p>;
  if (rows.length === 0) return <p className="card p-6 text-muted">{empty}</p>;
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-line bg-soft">
          <tr>
            {columns.map((column) => (
              <th key={column.title} className={`px-4 py-3 font-semibold ${column.right ? "text-right" : ""}`}>
                {column.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id ?? row.label} className="border-b border-line last:border-0">
              {columns.map((column) => (
                <td
                  key={column.title}
                  className={`px-4 py-2 ${column.right ? "text-right whitespace-nowrap tabular-nums" : ""}`}
                >
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Modal({ title, onClose, children }) {
  const dialog = useRef(null);
  // showModal() của trình duyệt tự giữ focus trong hộp thoại và đóng bằng phím Esc
  useEffect(() => dialog.current.showModal(), []);
  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-label={title}
      className="m-auto w-[calc(100%-2rem)] max-w-2xl rounded-xl p-6 text-ink backdrop:bg-slate-900/50"
    >
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-lg font-bold">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Đóng" className="btn btn-light px-3">
          <XIcon size={18} aria-hidden="true" />
        </button>
      </div>
      {children}
    </dialog>
  );
}

// field: { name, label, type, options: {giá trị: nhãn}, placeholder, hint, optional, ...thuộc tính của input }
export function Field({ label, hint, options, placeholder, optional, ...props }) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      {optional ? <span className="font-normal text-muted"> (không bắt buộc)</span> : " *"}
      {options ? (
        <select className="input mt-1 font-normal" required={!optional} {...props}>
          {placeholder && <option value="">{placeholder}</option>}
          {Object.entries(options).map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </select>
      ) : (
        <input className="input mt-1 font-normal" required={!optional} {...props} />
      )}
      {hint && <span className="mt-1 block text-xs font-normal text-muted">{hint}</span>}
    </label>
  );
}

// Form dùng chung cho đăng nhập, thêm, sửa. onSubmit nhận object {tên ô: giá trị}
export function Form({ fields = [], initial = {}, submitLabel = "Lưu", danger, onSubmit, children }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const entries = [...new FormData(event.target)].filter(([, value]) => value !== "");
    setBusy(true);
    setError("");
    try {
      await onSubmit(Object.fromEntries(entries));
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {children}
      {fields.map((field) => (
        <Field key={field.name} defaultValue={initial[field.name]} {...field} />
      ))}
      <ErrorText>{error}</ErrorText>
      <button disabled={busy} className={`btn w-full ${danger ? "btn-danger" : "btn-primary"}`}>
        {busy ? "Đang xử lý..." : submitLabel}
      </button>
    </form>
  );
}

export function FormModal({ title, onClose, ...form }) {
  return (
    <Modal title={title} onClose={onClose}>
      <Form {...form} />
    </Modal>
  );
}
