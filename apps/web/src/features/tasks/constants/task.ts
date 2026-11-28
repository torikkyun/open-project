import type { TaskPriority } from "@/api/types/common";

export const priorities: { value: TaskPriority; label: string }[] = [
  { value: "none", label: "Không" },
  { value: "low", label: "Thấp" },
  { value: "medium", label: "Trung bình" },
  { value: "high", label: "Cao" },
  { value: "highest", label: "Khẩn cấp" },
];

export const priorityValues = priorities.map((item) => item.value);
