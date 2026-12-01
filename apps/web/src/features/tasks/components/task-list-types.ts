import type { Dispatch, SetStateAction } from "react";
import type { Task, TaskUpdate } from "@/api/types/tasks";
import type { ProjectStatus } from "@/api/types/projects";
import type { TaskPriority, UUID } from "@/api/types/common";
import type { User } from "@/api/types/users";

export type TaskDraft = {
  parentTaskId: UUID | null;
  insertBeforeTaskId?: UUID;
  title: string;
  assigneeId: string;
  reporterId: string;
  priority: TaskPriority;
  startAt: string;
  dueAt: string;
};

export type TaskListContext = {
  canReorder: boolean;
  collapsedTasks: Record<UUID, true>;
  allTasksCollapsed: boolean;
  parentTaskIds: UUID[];
  members: User[];
  statuses: ProjectStatus[];
  membersById: Map<UUID, User>;
  rowSelection: Record<string, true>;
  allTasks: Task[];
  byId: Map<UUID, Task>;
  visibleTasks: Task[];
  children: Map<UUID, Task[]>;
  shortProjectKey: string;
  taskCodes: Map<UUID, string>;
  newTask: TaskDraft | null;
  quickCreateOpen: boolean;
  reorderPending: boolean;
  setRowSelection: Dispatch<SetStateAction<Record<string, true>>>;
  setCollapsedTasks: Dispatch<SetStateAction<Record<UUID, true>>>;
  setNewTask: Dispatch<SetStateAction<TaskDraft | null>>;
  openTaskDetail: (taskId: UUID) => void;
  updateTask: (taskId: UUID, changes: TaskUpdate) => void;
  toggleAllTasks: () => void;
  childrenHidden: boolean;
};
