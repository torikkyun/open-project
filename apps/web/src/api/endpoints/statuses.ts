import { jsonBody, request } from "../client";
import { projectPath } from "../paths";
import type { UUID } from "../types/common";
import type { ProjectStatus } from "../types/projects";

export const listStatuses = (projectId: UUID) =>
  request<ProjectStatus[]>(`${projectPath(projectId)}/statuses`);

export const createStatus = (
  projectId: UUID,
  body: Pick<ProjectStatus, "name" | "color" | "category">,
) =>
  request<ProjectStatus>(
    `${projectPath(projectId)}/statuses`,
    jsonBody("POST", body),
  );

export const updateStatus = (
  projectId: UUID,
  id: UUID,
  body: Partial<Pick<ProjectStatus, "name" | "color" | "category" | "position">>,
) =>
  request<ProjectStatus>(
    `${projectPath(projectId)}/statuses/${encodeURIComponent(id)}`,
    jsonBody("PATCH", body),
  );

export const deleteStatus = (projectId: UUID, id: UUID, moveTo?: UUID) =>
  request<void>(
    `${projectPath(projectId)}/statuses/${encodeURIComponent(id)}${
      moveTo ? `?${new URLSearchParams({ move_to_status_id: moveTo })}` : ""
    }`,
    { method: "DELETE" },
  );

export const reorderStatuses = (projectId: UUID, orderedIds: UUID[]) =>
  request<void>(
    `${projectPath(projectId)}/statuses/reorder`,
    jsonBody("POST", { ordered_ids: orderedIds }),
  );
