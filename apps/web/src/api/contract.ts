export type UUID = string;

export type TaskStatus = string;
export type TaskPriority = "none" | "low" | "medium" | "high" | "highest";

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

export interface ProjectSummary {
  id: UUID;
  name: string;
  project_key: string;
}

export interface TaskSummary {
  id: UUID;
  task_number: number;
  title: string;
  status_id: UUID;
  status: string;
  priority: TaskPriority;
  assignee_id: UUID | null;
  due_at: string | null;
}

export interface Notification {
  id: UUID;
  type: "assigned" | "mentioned" | "commented" | "status_changed";
  project_id: UUID;
  task_id: UUID;
  comment_id: UUID | null;
  event_id: UUID | null;
  actor: User | null;
  read_at: string | null;
  created_at: string;
  task: TaskSummary;
  project: ProjectSummary;
}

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

export interface Task {
  id: UUID;
  project_id: UUID;
  parent_task_id: UUID | null;
  task_number: number;
  title: string;
  description: string | null;
  status_id: UUID;
  status: TaskStatus;
  priority: TaskPriority;
  start_at: string | null;
  due_at: string | null;
  assignee_id: UUID | null;
  reporter_id: UUID;
  position: number;
  created_by: UUID;
  archived_at: string | null;
  labels: Label[];
  created_at: string;
  updated_at: string;
}

export interface TaskCreate {
  title: string;
  description: string | null;
  status_id?: UUID | null;
  priority: TaskPriority;
  start_at: string | null;
  due_at: string | null;
  assignee_id: UUID | null;
  reporter_id?: UUID | null;
  parent_task_id?: UUID | null;
  label_ids?: UUID[];
}

export type TaskUpdate = Partial<
  Omit<TaskCreate, "parent_task_id" | "status_id">
> & {
  status_id?: UUID;
};

export interface TaskReorder {
  parent_task_id: UUID | null;
  task_ids: UUID[];
}

export interface Comment {
  id: UUID;
  task_id: UUID;
  author_id: UUID;
  body: string;
  reply_to_id: UUID | null;
  edited_at: string | null;
  created_at: string;
}

export interface CommentCreate {
  body: string;
  reply_to_id?: UUID | null;
}

export interface ChecklistItem {
  id: UUID;
  checklist_id: UUID;
  content: string;
  done: boolean;
  position: number;
}

export interface Checklist {
  id: UUID;
  task_id: UUID;
  title: string;
  position: number;
  items: ChecklistItem[];
  created_at: string;
}

export type LinkKind = "blocks" | "relates" | "duplicates";

export interface TaskLink {
  id: UUID;
  source_task_id: UUID;
  target_task_id: UUID;
  kind: LinkKind;
  direction: "incoming" | "outgoing";
  task: TaskSummary;
  created_at: string;
}

export interface Watcher {
  user: User;
  subscribed: boolean;
  created_at: string;
}

export interface TaskEvent {
  id: UUID;
  task_id: UUID;
  actor: User;
  kind: string;
  payload: {
    from?: string | null;
    to?: string | null;
    subject?: string | null;
  };
  created_at: string;
}

export interface TaskFeedItem {
  id: UUID;
  task_id: UUID;
  type: "comment" | "event";
  actor: User;
  created_at: string;
  comment: Comment | null;
  event: TaskEvent | null;
}

export interface MyTask extends Task {
  project: ProjectSummary;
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

export interface Attachment {
  id: UUID;
  task_id: UUID;
  comment_id: UUID | null;
  uploader_id: UUID;
  original_name: string;
  content_type: string;
  size_bytes: number;
  created_at: string;
}
