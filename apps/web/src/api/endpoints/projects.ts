import { jsonBody, request } from "../client";
import { projectPath } from "../paths";
import type { UUID } from "../types/common";
import type { Project, ProjectCreate, ProjectUpdate } from "../types/projects";

export const listProjects = () => request<Project[]>("/projects");

export const createProject = (body: ProjectCreate) =>
  request<Project>("/projects", jsonBody("POST", body));

export const updateProject = (projectId: UUID, body: ProjectUpdate) =>
  request<Project>(projectPath(projectId), jsonBody("PATCH", body));

export const deleteProject = (projectId: UUID) =>
  request<void>(projectPath(projectId), { method: "DELETE" });
