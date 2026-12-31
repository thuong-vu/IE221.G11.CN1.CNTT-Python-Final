import { BuildingsIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { Link } from "react-router";

import { api } from "../api";
import { Form } from "../components/ui";

function AuthPage({ title, children }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-primary-dark p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-6 sm:p-8">
        <p className="mb-6 flex items-center gap-2 font-semibold text-accent">
          <BuildingsIcon size={24} weight="fill" aria-hidden="true" />
          Quản lý khách sạn
        </p>
        <h1 className="mb-5 text-2xl font-bold">{title}</h1>
        {children}
      </div>
    </main>
  );
}

const username = { name: "username", label: "Tên đăng nhập", autoComplete: "username" };
const link = "font-semibold text-primary underline";

export function Login({ onLogin }) {
  return (
    <AuthPage title="Đăng nhập">
      <Form
        fields={[
          username,
          { name: "password", label: "Mật khẩu", type: "password", autoComplete: "current-password" },
        ]}
        submitLabel="Đăng nhập"
        onSubmit={async (values) => onLogin(await api("/auth/login", "POST", values))}
      />
      <p className="mt-5 text-sm">
        Nhân viên mới?{" "}
        <Link to="/register" className={link}>
          Đăng ký tài khoản
        </Link>
      </p>
    </AuthPage>
  );
}

export function Register() {
  const [done, setDone] = useState(false);

  async function submit(values) {
    await api("/auth/register", "POST", values);
    setDone(true);
  }

  return (
    <AuthPage title="Đăng ký nhân viên">
      {done ? (
        <p role="status">Đăng ký thành công. Bạn đăng nhập được sau khi quản trị viên duyệt tài khoản.</p>
      ) : (
        <Form
          fields={[
            { name: "full_name", label: "Họ tên", autoComplete: "name" },
            { name: "phone", label: "Số điện thoại", type: "tel", autoComplete: "tel" },
            { ...username, hint: "3-30 ký tự, không dấu, không khoảng trắng" },
            {
              name: "password",
              label: "Mật khẩu",
              type: "password",
              minLength: 8,
              hint: "Ít nhất 8 ký tự",
              autoComplete: "new-password",
            },
          ]}
          submitLabel="Đăng ký"
          onSubmit={submit}
        />
      )}
      <p className="mt-5 text-sm">
        <Link to="/" className={link}>
          Về trang đăng nhập
        </Link>
      </p>
    </AuthPage>
  );
}
