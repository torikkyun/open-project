import { jsonBody, request } from "../client";
import { projectPath } from "../paths";
import type { UUID } from "../types/common";
import type { User } from "../types/users";

export const listMembers = (projectId: UUID) =>
  request<User[]>(`${projectPath(projectId)}/members`);

export const listMemberCandidates = (projectId: UUID) =>
  request<User[]>(`${projectPath(projectId)}/members/candidates`);

export const addMember = (projectId: UUID, userId: UUID) =>
  request<void>(
    `${projectPath(projectId)}/members`,
    jsonBody("POST", { user_id: userId }),
  );

export const removeMember = (projectId: UUID, userId: UUID) =>
  request<void>(
    `${projectPath(projectId)}/members/${encodeURIComponent(userId)}`,
    { method: "DELETE" },
  );
