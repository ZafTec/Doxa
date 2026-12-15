import { api } from "../client";

export const authClientApi = {
  /** Browser sends the session cookie automatically (axios withCredentials). */
  logout: () => api.post<{ ok: true }>("/auth/logout"),

  login: (payload: { email: string; password: string }) =>
    api.post<{ ok: true }>("/auth/login", payload),

  changePassword: (payload: { currentPassword?: string; newPassword: string }) =>
    api.post<{ ok: true }>("/auth/password", payload),

  setup: (payload: { token: string; email: string; name?: string; password: string }) =>
    api.post<{ ok: true }>("/auth/setup", payload),
};
