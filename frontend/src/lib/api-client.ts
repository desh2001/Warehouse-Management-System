export type User = {
  name: string;
  username: string;
  roles: string[];
  permissions: string[];
};
export type Site = {
  id: string;
  name: string;
  code: string;
  description?: string;
  address?: string;
  warehouseId?: string;
  isActive: boolean;
  _count: { zones?: number; slots?: number };
};
export type Usage = {
  summary: {
    totalSlots: number;
    occupiedSlots: number;
    blockedSlots?: number;
    slotOccupancyPercentage: number;
  };
  capacityUtilization: {
    unit: string;
    used: number;
    capacity?: number;
    maximum?: number;
  }[];
};
const base = import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";
export async function api<T = unknown>(
  path: string,
  method = "GET",
  body?: unknown,
) {
  const token = sessionStorage.getItem("depot.token");
  const response = await fetch(base + path, {
    method,
    signal: AbortSignal.timeout(20000),
    headers: {
      ...(token && path != "/auth/login"
        ? { Authorization: "Bearer " + token }
        : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: JSON.stringify(body),
  }).catch(() => {
    throw Error(
      "Unable to reach the warehouse API. Check your connection and try again.",
    );
  });
  if (
    response.status === 401 &&
    path != "/auth/login" &&
    token === sessionStorage.getItem("depot.token")
  )
    window.dispatchEvent(new Event("expired"));
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success) {
    const fallback =
      path.startsWith("/storage/erp-pallets") && response.status >= 500
        ? "Cannot reach the ERP. Ask your administrator to check the ERP API URL and connection."
        : response.status === 409
          ? "This change conflicts with existing data. Refresh and check the current status."
          : response.status === 404
            ? "Record not found. Check the reference and try again."
            : response.status === 400
              ? "Check the fields and try again."
              : "Request failed (" + response.status + "). Please try again.";
    throw Error(result?.message || fallback);
  }
  return result as { data: T; pagination?: { totalPages: number } };
}
export async function list(path: string) {
  const rows: Site[] = [];
  for (let page = 1; ; page++) {
    const { data, pagination } = await api<
      Site[] | { items: Site[]; pagination: { totalPages: number } }
    >(path + (path.includes("?") ? "&" : "?") + "limit=100&page=" + page);
    rows.push(...(Array.isArray(data) ? data : data.items));
    if (
      page >=
      (Array.isArray(data)
        ? pagination!.totalPages
        : data.pagination.totalPages)
    )
      return rows;
  }
}
