import type { TaskPriority, TaskStatus, UUID } from "./common";
import type { Label, ProjectSummary } from "./projects";
import type { User } from "./users";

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

export interface MyTask extends Task {
  project: ProjectSummary;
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
