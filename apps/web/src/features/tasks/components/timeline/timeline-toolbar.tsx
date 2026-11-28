import { CalendarDays } from "lucide-react";

import type { ProjectStatus } from "@/api/types/projects";
import type { User } from "@/api/types/users";
import { Button } from "@/components/ui/button";
import { TaskListFilters } from "../task-list-filters";
import { scaleOptions, type TimelineScale } from "./timeline-scale";

export function TimelineToolbar({
  search,
  onSearchChange,
  assigneeFilter,
  onAssigneeChange,
  statusFilter,
  onStatusChange,
  members,
  statuses,
  scale,
  onScaleChange,
  onToday,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  assigneeFilter: string;
  onAssigneeChange: (value: string) => void;
  statusFilter: string;
  onStatusChange: (value: string) => void;
  members: User[];
  statuses: ProjectStatus[];
  scale: TimelineScale;
  onScaleChange: (scale: TimelineScale) => void;
  onToday: () => void;
}) {
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
      <div className="min-w-0" style={{ width: "min(52rem, 58%)" }}>
        <TaskListFilters
          search={search}
          setSearch={onSearchChange}
          assigneeFilter={assigneeFilter}
          setAssigneeFilter={onAssigneeChange}
          statusFilter={statusFilter}
          setStatusFilter={onStatusChange}
          members={members}
          statuses={statuses}
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onToday}>
          <CalendarDays data-icon="inline-start" />
          Hôm nay
        </Button>
        <div
          className="flex items-center rounded-lg border border-border/70 bg-muted/40 p-0.5"
          role="group"
          aria-label="Độ chia timeline"
        >
          {scaleOptions.map((option) => (
            <Button
              key={option.value}
              type="button"
              size="sm"
              variant={scale === option.value ? "secondary" : "ghost"}
              aria-pressed={scale === option.value}
              onClick={() => onScaleChange(option.value)}
            >
              {option.label}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
