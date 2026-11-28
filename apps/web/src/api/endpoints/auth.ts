import { jsonBody, request } from "../client";

export const login = (email: string, password: string) =>
  request<void>("/auth/login", jsonBody("POST", { email, password }), false);

export const refresh = () =>
  request<void>("/auth/refresh", { method: "POST" }, false);

export const logout = () =>
  request<void>("/auth/logout", { method: "POST" }, false);

export const requestPasswordReset = (email: string) =>
  request<void>("/auth/password-reset", jsonBody("POST", { email }), false);

export const confirmPasswordReset = (token: string, password: string) =>
  request<void>(
    "/auth/password-reset/confirm",
    jsonBody("POST", { token, password }),
    false,
  );
