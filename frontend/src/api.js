import { useCallback, useEffect, useState } from "react";

// Gọi API, trả về dữ liệu hoặc ném Error có thông báo tiếng Việt
export async function api(path, method = "GET", body) {
  let response;
  try {
    response = await fetch("/api" + path, {
      method,
      headers: body ? { "Content-Type": "application/json" } : {},
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error("Không kết nối được máy chủ, vui lòng thử lại");
  }
  if (response.status === 401 && !path.startsWith("/auth/")) {
    window.location.reload(); // hết phiên: tải lại trang để về màn hình đăng nhập
  }
  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.detail ?? "Máy chủ gặp lỗi, vui lòng thử lại");
  return data;
}

// Tải dữ liệu khi mở trang; reload() để tải lại sau khi thêm, sửa, xóa
export function useApi(path) {
  const [state, setState] = useState({ data: null, error: "" });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let ignore = false; // bỏ kết quả cũ nếu path đã đổi
    api(path)
      .then((data) => !ignore && setState({ data, error: "" }))
      .catch((error) => !ignore && setState({ data: null, error: error.message }));
    return () => {
      ignore = true;
    };
  }, [path, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { ...state, reload };
}
