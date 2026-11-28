import { jsonBody, request } from "../client";
import type { UUID } from "../types/common";
import type { ApiToken, ApiTokenCreate, ApiTokenCreated } from "../types/users";

export const listApiTokens = () => request<ApiToken[]>("/users/me/api-tokens");

export const createApiToken = (body: ApiTokenCreate) =>
  request<ApiTokenCreated>("/users/me/api-tokens", jsonBody("POST", body));

export const deleteApiToken = (tokenId: UUID) =>
  request<void>(`/users/me/api-tokens/${encodeURIComponent(tokenId)}`, {
    method: "DELETE",
  });
