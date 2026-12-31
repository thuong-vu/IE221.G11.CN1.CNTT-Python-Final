export const money = (value) => value.toLocaleString("vi-VN") + " ₫";
export const date = (value) => value.slice(0, 10).split("-").reverse().join("/");
export const dateTime = (value) =>
  new Date(value).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    dateStyle: "short",
    timeStyle: "short",
  });

// Ngày hôm nay theo giờ Việt Nam, dạng YYYY-MM-DD
export const today = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });

export function addDays(day, count) {
  const result = new Date(day + "T00:00:00Z");
  result.setUTCDate(result.getUTCDate() + count);
  return result.toISOString().slice(0, 10);
}

export const countNights = (start, end) => (new Date(end) - new Date(start)) / 86_400_000;

export const ROLES = { admin: "Quản trị viên", receptionist: "Lễ tân" };
export const USER_STATUS = { pending: "Chờ duyệt", active: "Hoạt động", locked: "Đã khóa" };
export const ROOM_STATUS = {
  ready: "Trống",
  occupied: "Đang ở",
  reserved: "Khách sắp đến",
  cleaning: "Đang dọn",
  maintenance: "Bảo trì",
};
export const BOOKING_STATUS = {
  booked: "Đã đặt",
  checked_in: "Đang ở",
  checked_out: "Đã trả",
  cancelled: "Đã hủy",
};
export const PAYMENTS = { cash: "Tiền mặt", transfer: "Chuyển khoản", card: "Thẻ" };
