const BASE = import.meta.env.VITE_API_URL || "/api";

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  if (res.status === 401) {
    // Try token refresh
    const refreshRes = await fetch(`${BASE}/auth/refresh`, {
      method: "POST",
      credentials: "include",
    });
    if (refreshRes.ok) {
      // Retry original request
      const retry = await fetch(`${BASE}${path}`, {
        credentials: "include",
        headers: { "Content-Type": "application/json", ...(options.headers || {}) },
        ...options,
      });
      if (!retry.ok) {
        const err = await retry.json().catch(() => ({ error: "Request failed" }));
        throw new ApiError(retry.status, err);
      }
      return retry.json();
    } else {
      // Refresh failed – redirect to login
      window.location.href = "/login";
      throw new ApiError(401, { error: "Session expired" });
    }
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Request failed" }));
    throw new ApiError(res.status, err);
  }

  return res.json();
}

export class ApiError extends Error {
  status: number;
  data: Record<string, unknown>;
  constructor(status: number, data: Record<string, unknown>) {
    super((data.error as string) || "API error");
    this.status = status;
    this.data   = data;
  }
}

// ── Auth ───────────────────────────────────────────────────────────────────────
export const authApi = {
  register: (body: Record<string, string>) =>
    request("/auth/register", { method: "POST", body: JSON.stringify(body) }),
  login: (email: string, password: string) =>
    request<{ user: import("../types").User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  logout: () => request("/auth/logout", { method: "POST" }),
  me: () => request<import("../types").User>("/auth/me"),
  refresh: () => request("/auth/refresh", { method: "POST" }),
};

// ── Donations ──────────────────────────────────────────────────────────────────
export const donationsApi = {
  create: (body: Record<string, unknown>) =>
    request("/donations", { method: "POST", body: JSON.stringify(body) }),
  list: () => request<import("../types").Donation[]>("/donations"),
  updateStatus: (id: string, status: string) =>
    request(`/donations/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }),
};

// ── Blood Requests ─────────────────────────────────────────────────────────────
export const requestsApi = {
  create: (body: Record<string, unknown>) =>
    request("/requests", { method: "POST", body: JSON.stringify(body) }),
  list: () => request<import("../types").BloodRequest[]>("/requests"),
  updateStatus: (id: string, status: string) =>
    request(`/requests/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }),
};

// ── Inventory ──────────────────────────────────────────────────────────────────
export const inventoryApi = {
  get: () => request<import("../types").Inventory>("/inventory"),
  set: (bloodGroup: string, units: number) =>
    request(`/inventory/${bloodGroup}`, { method: "PUT", body: JSON.stringify({ units }) }),
};

// ── Admin ──────────────────────────────────────────────────────────────────────
export const adminApi = {
  stats: () => request<import("../types").AdminStats>("/admin/stats"),
  users: () => request<import("../types").User[]>("/admin/users"),
};

// ── Search ─────────────────────────────────────────────────────────────────────
export const searchApi = {
  donors: (bloodGroup: string) =>
    request(`/search/donors?bloodGroup=${encodeURIComponent(bloodGroup)}`),
};

// ── Profile ────────────────────────────────────────────────────────────────────
export const profileApi = {
  update: (body: Record<string, string>) =>
    request("/profile", { method: "PUT", body: JSON.stringify(body) }),
};
