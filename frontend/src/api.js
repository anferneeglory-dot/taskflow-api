export const API_URL = import.meta.env.VITE_API_URL || "https://taskflow-api-4e9t.onrender.com";

async function request(path, { token, ...options } = {}) {
  const headers = { ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API_URL}${path}`, { ...options, headers });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const detail = data?.detail;
    const message = Array.isArray(detail) ? detail.map((d) => d.msg).join(", ") : detail;
    const error = new Error(message || `Request failed (${res.status})`);
    error.status = res.status;
    throw error;
  }
  return data;
}

const json = (body) => ({ headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export const api = {
  register: (email, password) => request("/auth/register", { method: "POST", ...json({ email, password }) }),
  login: (email, password) =>
    request("/auth/login", {
      method: "POST",
      body: new URLSearchParams({ username: email, password }),
    }),
  listTasks: (token, status) =>
    request(`/tasks?limit=100${status ? `&status_filter=${status}` : ""}`, { token }),
  createTask: (token, task) => request("/tasks", { method: "POST", token, ...json(task) }),
  updateTask: (token, id, changes) => request(`/tasks/${id}`, { method: "PATCH", token, ...json(changes) }),
  deleteTask: (token, id) => request(`/tasks/${id}`, { method: "DELETE", token }),
};
