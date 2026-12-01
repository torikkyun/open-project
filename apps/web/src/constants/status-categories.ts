import type { LucideIcon } from "lucide-react";
import {
  Circle,
  CircleCheck,
  CircleDashed,
  CircleDot,
  CircleSlash,
} from "lucide-react";

import type { ProjectStatus } from "@/api/types/projects";

export const statusCategoryIcons: Record<
  ProjectStatus["category"],
  LucideIcon
> = {
  backlog: CircleDashed,
  unstarted: Circle,
  started: CircleDot,
  completed: CircleCheck,
  canceled: CircleSlash,
};

export const statusCategories: {
  value: ProjectStatus["category"];
  label: string;
}[] = [
  { value: "backlog", label: "Tồn đọng" },
  { value: "unstarted", label: "Chưa bắt đầu" },
  { value: "started", label: "Đang làm" },
  { value: "completed", label: "Hoàn thành" },
  { value: "canceled", label: "Đã hủy" },
];
