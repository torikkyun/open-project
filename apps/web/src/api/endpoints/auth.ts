import { api } from "@/api/client"
import type { LoginResponse, Me } from "@/api/types"

export function login(email: string, password: string) {
  return api<LoginResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  })
}

export function getMe() {
  return api<Me>("/auth/me")
}
