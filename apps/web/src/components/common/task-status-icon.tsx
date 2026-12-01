import { cn } from "cn";
import type { CSSProperties } from "react";
import type { ProjectStatus } from "@/api/types/projects";
import { statusCategoryIcons } from "@/constants/status-categories";

export function TaskStatusIcon({
  status,
  className,
}: {
  status: Pick<ProjectStatus, "category" | "color">;
  className?: string;
}) {
  const Icon = statusCategoryIcons[status.category];
  return (
    <span
      className={cn(
        "inline-flex size-5 shrink-0 items-center justify-center rounded-md bg-(--status-tint) text-(--status-color)",
        className,
      )}
      style={
        {
          "--status-color": status.color,
          "--status-tint": `${status.color}1f`,
        } as CSSProperties
      }
      aria-hidden="true"
    >
      <Icon className="size-3.5" />
    </span>
  );
}
