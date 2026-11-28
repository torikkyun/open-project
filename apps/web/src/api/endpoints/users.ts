import { jsonBody, request } from "../client";
import type { UUID } from "../types/common";
import type { User, UserCreate, UserInvite, UserUpdate } from "../types/users";

export const currentUser = () => request<User>("/users/me");

export const updateProfile = (fullName?: string, file?: File) => {
  const body = new FormData();
  if (fullName !== undefined) body.append("full_name", fullName);
  if (file) body.append("avatar", file);
  return request<User>("/users/me", { method: "PATCH", body });
};

export const updateAvatar = (file: File) => updateProfile(undefined, file);

export const listUsers = () => request<User[]>("/users");

export const createUser = (body: UserCreate) =>
  request<UserInvite>("/users", jsonBody("POST", body));

export const updateUser = (userId: UUID, body: UserUpdate) =>
  request<User>(
    `/users/admin/${encodeURIComponent(userId)}`,
    jsonBody("PATCH", body),
  );

export const deleteUser = (userId: UUID) =>
  request<void>(`/users/admin/${encodeURIComponent(userId)}`, {
    method: "DELETE",
  });
