import type { TaskPriority, UUID } from "./common";

export interface Project {
  id: UUID;
  name: string;
  project_key: string;
  description: string | null;
  owner_id: UUID;
  github_repo: string | null;
  github_webhook_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProjectCreate {
  name: string;
  project_key: string;
  description: string | null;
}

export interface ProjectUpdate {
  name?: string;
  project_key?: string;
  description?: string | null;
  github_repo?: string | null;
  github_webhook_secret?: string | null;
}

export interface ProjectSummary {
  id: UUID;
  name: string;
  project_key: string;
}

export interface ProjectStatus {
  id: UUID;
  project_id: UUID;
  key: string;
  name: string;
  color: string;
  category: "backlog" | "unstarted" | "started" | "completed" | "canceled";
  position: number;
  created_at: string;
}

export interface Label {
  id: UUID;
  project_id: UUID;
  name: string;
  color: string;
  created_at: string;
}

export interface ViewFilters {
  q?: string | null;
  status_ids?: UUID[];
  label_ids?: UUID[];
  assignee_ids?: UUID[];
  unassigned?: boolean;
  priorities?: TaskPriority[];
  due?: "overdue" | "today" | "week" | "none" | null;
  due_from?: string | null;
  due_to?: string | null;
  include_archived?: boolean;
}

export interface ProjectView {
  id: UUID;
  project_id: UUID;
  created_by: UUID;
  name: string;
  view_type: "list" | "board" | "timeline" | "calendar";
  filters: ViewFilters;
  is_private: boolean;
  position: number;
  created_at: string;
  updated_at: string;
}
