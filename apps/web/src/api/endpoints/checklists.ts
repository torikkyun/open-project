import { jsonBody, request } from "../client";
import { taskPath } from "../paths";
import type { UUID } from "../types/common";
import type { Checklist, ChecklistItem } from "../types/tasks";

const checklistPath = (projectId: UUID, taskId: UUID, id: UUID) =>
  `${taskPath(projectId, taskId)}/checklists/${encodeURIComponent(id)}`;

export const listChecklists = (projectId: UUID, taskId: UUID) =>
  request<Checklist[]>(`${taskPath(projectId, taskId)}/checklists`);

export const createChecklist = (
  projectId: UUID,
  taskId: UUID,
  title: string,
) =>
  request<Checklist>(
    `${taskPath(projectId, taskId)}/checklists`,
    jsonBody("POST", { title }),
  );

export const updateChecklist = (
  projectId: UUID,
  taskId: UUID,
  id: UUID,
  title: string,
) =>
  request<Checklist>(
    checklistPath(projectId, taskId, id),
    jsonBody("PATCH", { title }),
  );

export const deleteChecklist = (projectId: UUID, taskId: UUID, id: UUID) =>
  request<void>(checklistPath(projectId, taskId, id), { method: "DELETE" });

export const createChecklistItem = (
  projectId: UUID,
  taskId: UUID,
  id: UUID,
  content: string,
) =>
  request<ChecklistItem>(
    `${checklistPath(projectId, taskId, id)}/items`,
    jsonBody("POST", { content }),
  );

export const updateChecklistItem = (
  projectId: UUID,
  taskId: UUID,
  id: UUID,
  itemId: UUID,
  body: Partial<Pick<ChecklistItem, "content" | "done" | "position">>,
) =>
  request<ChecklistItem>(
    `${checklistPath(projectId, taskId, id)}/items/${encodeURIComponent(itemId)}`,
    jsonBody("PATCH", body),
  );

export const deleteChecklistItem = (
  projectId: UUID,
  taskId: UUID,
  id: UUID,
  itemId: UUID,
) =>
  request<void>(
    `${checklistPath(projectId, taskId, id)}/items/${encodeURIComponent(itemId)}`,
    { method: "DELETE" },
  );
