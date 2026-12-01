import type { LucideIcon } from "lucide-react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ChevronsUp,
  Minus,
} from "lucide-react";

import type { TaskPriority } from "@/api/types/common";

export const priorities: {
  value: TaskPriority;
  label: string;
  icon: LucideIcon;
  iconClassName: string;
}[] = [
  {
    value: "none",
    label: "Không",
    icon: Minus,
    iconClassName: "text-muted-foreground",
  },
  {
    value: "low",
    label: "Thấp",
    icon: ArrowDown,
    iconClassName: "text-muted-foreground",
  },
  {
    value: "medium",
    label: "Trung bình",
    icon: ArrowRight,
    iconClassName: "text-foreground/70",
  },
  {
    value: "high",
    label: "Cao",
    icon: ArrowUp,
    iconClassName: "text-warning",
  },
  {
    value: "highest",
    label: "Khẩn cấp",
    icon: ChevronsUp,
    iconClassName: "text-destructive",
  },
];

export const priorityValues = priorities.map((item) => item.value);
