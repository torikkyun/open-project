import { jsonBody, request } from "../client";
import { projectPath } from "../paths";
import type { UUID } from "../types/common";
import type { ProjectView } from "../types/projects";

export const listViews = (projectId: UUID) =>
  request<ProjectView[]>(`${projectPath(projectId)}/views`);

export const createView = (
  projectId: UUID,
  body: Pick<ProjectView, "name" | "view_type" | "filters" | "is_private">,
) =>
  request<ProjectView>(
    `${projectPath(projectId)}/views`,
    jsonBody("POST", body),
  );

export const updateView = (
  projectId: UUID,
  id: UUID,
  body: Partial<Pick<ProjectView, "name" | "view_type" | "filters" | "position">>,
) =>
  request<ProjectView>(
    `${projectPath(projectId)}/views/${encodeURIComponent(id)}`,
    jsonBody("PATCH", body),
  );

export const deleteView = (projectId: UUID, id: UUID) =>
  request<void>(`${projectPath(projectId)}/views/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
