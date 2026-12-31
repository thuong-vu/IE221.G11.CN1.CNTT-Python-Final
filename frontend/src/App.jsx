import {
  BedIcon,
  BuildingsIcon,
  CalendarCheckIcon,
  ChartBarIcon,
  HouseIcon,
  IdentificationBadgeIcon,
  ListIcon,
  MagnifyingGlassIcon,
  ReceiptIcon,
  SignOutIcon,
  TagIcon,
  UsersIcon,
} from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { Navigate, NavLink, Route, Routes, useLocation } from "react-router";

import { api } from "./api";
import { ROLES } from "./format";
import { Login, Register } from "./pages/Auth";
import Bookings from "./pages/Bookings";
import Customers from "./pages/Customers";
import Dashboard from "./pages/Dashboard";
import { InvoiceDetail, Invoices } from "./pages/Invoices";
import NewBooking from "./pages/NewBooking";
import Revenue from "./pages/Revenue";
import Rooms from "./pages/Rooms";
import RoomTypes from "./pages/RoomTypes";
import Users from "./pages/Users";

const MENU = [
  { to: "/", label: "Tổng quan", icon: HouseIcon },
  { to: "/search", label: "Tìm phòng trống", icon: MagnifyingGlassIcon },
  { to: "/bookings", label: "Đặt phòng", icon: CalendarCheckIcon },
  { to: "/customers", label: "Khách", icon: UsersIcon },
  { to: "/rooms", label: "Phòng", icon: BedIcon },
  { to: "/room-types", label: "Loại phòng", icon: TagIcon },
  { to: "/invoices", label: "Hóa đơn", icon: ReceiptIcon },
  { to: "/revenue", label: "Doanh thu", icon: ChartBarIcon, admin: true },
  { to: "/users", label: "Nhân viên", icon: IdentificationBadgeIcon, admin: true },
];

export default function App() {
  const [user, setUser] = useState(undefined); // undefined: đang kiểm tra, null: chưa đăng nhập

  useEffect(() => {
    api("/auth/me").then(setUser, () => setUser(null));
  }, []);

  if (user === undefined) return <p className="p-6" role="status">Đang tải...</p>;
  if (user === null) {
    return (
      <Routes>
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<Login onLogin={setUser} />} />
      </Routes>
    );
  }

  const isAdmin = user.role === "admin";
  return (
    <Layout user={user} onLogout={() => setUser(null)}>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/search" element={<NewBooking />} />
        <Route path="/bookings" element={<Bookings />} />
        <Route path="/customers" element={<Customers />} />
        <Route path="/rooms" element={<Rooms isAdmin={isAdmin} />} />
        <Route path="/room-types" element={<RoomTypes isAdmin={isAdmin} />} />
        <Route path="/invoices" element={<Invoices />} />
        <Route path="/invoices/:id" element={<InvoiceDetail />} />
        {isAdmin && <Route path="/revenue" element={<Revenue />} />}
        {isAdmin && <Route path="/users" element={<Users me={user} />} />}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}

function Layout({ user, onLogout, children }) {
  const [open, setOpen] = useState(false); // menu trên điện thoại
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);

  async function logout() {
    await api("/auth/logout", "POST");
    onLogout();
  }

  return (
    <div className="min-h-dvh lg:flex">
      <a href="#main" className="sr-only focus:not-sr-only focus:p-3">
        Bỏ qua menu
      </a>
      <aside className="bg-primary-dark text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-60 lg:shrink-0 lg:flex-col print:hidden">
        <div className="flex items-center justify-between px-5 py-4">
          <span className="flex items-center gap-2 text-lg font-bold">
            <BuildingsIcon size={26} weight="fill" className="text-amber-300" aria-hidden="true" />
            Khách sạn
          </span>
          <button
            className="btn px-3 focus-visible:outline-white lg:hidden"
            aria-expanded={open}
            aria-label="Menu"
            onClick={() => setOpen(!open)}
          >
            <ListIcon size={24} aria-hidden="true" />
          </button>
        </div>
        <div className={`${open ? "block" : "hidden"} px-3 pb-4 lg:flex lg:flex-1 lg:flex-col lg:overflow-y-auto`}>
          <nav className="space-y-1">
            {MENU.filter((item) => !item.admin || user.role === "admin").map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  `flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm focus-visible:outline-white ${
                    isActive ? "bg-white font-semibold text-primary" : "text-blue-100 hover:bg-white/10"
                  }`
                }
              >
                <item.icon size={20} aria-hidden="true" />
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-4 border-t border-white/20 pt-4 lg:mt-auto">
            <p className="px-3 text-sm font-semibold">{user.full_name}</p>
            <p className="px-3 text-xs text-blue-200">{ROLES[user.role]}</p>
            <button className="btn mt-2 px-3 text-blue-100 hover:bg-white/10 focus-visible:outline-white" onClick={logout}>
              <SignOutIcon size={20} aria-hidden="true" />
              Đăng xuất
            </button>
          </div>
        </div>
      </aside>
      <main id="main" className="min-w-0 flex-1 p-4 lg:p-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
