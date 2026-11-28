import type { TaskPriority, UUID } from "@/api/types/common";

export const priorities: { value: TaskPriority; label: string }[] = [
  { value: "none", label: "Không" },
  { value: "low", label: "Thấp" },
  { value: "medium", label: "Trung bình" },
  { value: "high", label: "Cao" },
  { value: "highest", label: "Khẩn cấp" },
];

export const priorityValues = priorities.map((item) => item.value);

export const taskQueryKey = (projectId: UUID) => ["project-tasks", projectId];
export const memberQueryKey = (projectId: UUID) => [
  "project-members",
  projectId,
];
export const statusQueryKey = (projectId: UUID) => [
  "project-statuses",
  projectId,
];
