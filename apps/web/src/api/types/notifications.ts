import type { UUID } from "./common";
import type { ProjectSummary } from "./projects";
import type { TaskSummary } from "./tasks";
import type { User } from "./users";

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
