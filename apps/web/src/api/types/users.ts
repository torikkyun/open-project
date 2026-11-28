import type { UUID } from "./common";

export interface User {
  id: UUID;
  email: string;
  full_name: string;
  avatar_url: string | null;
  role: "admin" | "employee";
  is_active: boolean;
  created_at: string;
}

export interface UserCreate {
  email: string;
  full_name: string;
}

export interface UserInvite {
  user: User;
  reset_url: string;
}

export interface UserUpdate {
  full_name?: string;
  role?: User["role"];
  is_active?: boolean;
}

export interface ApiToken {
  id: UUID;
  name: string;
  created_at: string;
  last_used_at: string | null;
}

export interface ApiTokenCreate {
  name: string;
}

export interface ApiTokenCreated {
  token: string;
  item: ApiToken;
}
