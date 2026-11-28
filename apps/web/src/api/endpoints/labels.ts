import { jsonBody, request } from "../client";
import { projectPath } from "../paths";
import type { UUID } from "../types/common";
import type { Label } from "../types/projects";

export const listLabels = (projectId: UUID) =>
  request<Label[]>(`${projectPath(projectId)}/labels`);

export const createLabel = (projectId: UUID, body: Pick<Label, "name" | "color">) =>
  request<Label>(`${projectPath(projectId)}/labels`, jsonBody("POST", body));

export const updateLabel = (
  projectId: UUID,
  id: UUID,
  body: Partial<Pick<Label, "name" | "color">>,
) =>
  request<Label>(
    `${projectPath(projectId)}/labels/${encodeURIComponent(id)}`,
    jsonBody("PATCH", body),
  );

export const deleteLabel = (projectId: UUID, id: UUID) =>
  request<void>(`${projectPath(projectId)}/labels/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
