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
      <div className="min-w-0 flex-1">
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
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
        <div
          className="inline-flex items-center gap-0.5 rounded-lg bg-muted/60 p-0.5"
          role="group"
          aria-label="Độ chia timeline"
        >
          {scaleOptions.map((option) => {
            const active = scale === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => onScaleChange(option.value)}
                className={`h-6 rounded-md px-2 text-meta transition-colors duration-150 ${
                  active
                    ? "bg-background font-medium text-foreground shadow-sm ring-1 ring-border/50"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onToday}
          className="h-7 text-xs"
        >
          <CalendarDays data-icon="inline-start" />
          Hôm nay
        </Button>
      </div>
    </div>
  );
}
