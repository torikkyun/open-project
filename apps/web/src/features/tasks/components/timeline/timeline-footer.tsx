import { Plus, RotateCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ProjectTasksState } from "../../hooks/use-project-tasks";

export function TimelineFooter({
  tasks,
  visibleCount,
  filtered,
  selectedCount,
  onSubmit,
}: {
  tasks: ProjectTasksState;
  visibleCount: number;
  filtered: boolean;
  selectedCount: number;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2 text-meta text-muted-foreground">
      <div className="min-w-0 w-80 shrink-0">
        {tasks.quickCreateOpen ? (
          <form
            className="flex min-w-0 items-center gap-2"
            onSubmit={onSubmit}
          >
            <Input
              autoFocus
              value={tasks.quickCreateTitle}
              onChange={(event) =>
                tasks.setQuickCreateTitle(event.target.value)
              }
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  tasks.setQuickCreateOpen(false);
                }
              }}
              placeholder="Nhập tên công việc"
              aria-label="Tiêu đề công việc mới"
              maxLength={200}
              className="min-w-0 flex-1"
            />
            <Button
              type="submit"
              size="sm"
              disabled={!tasks.quickCreateTitle.trim() || tasks.createPending}
            >
              {tasks.createPending ? "Đang tạo..." : "Tạo"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={tasks.createPending}
              onClick={() => tasks.setQuickCreateOpen(false)}
            >
              Hủy
            </Button>
          </form>
        ) : (
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              tasks.setQuickCreateTitle("");
              tasks.setQuickCreateOpen(true);
            }}
            disabled={tasks.newTask !== null}
          >
            <Plus data-icon="inline-start" />
            Tạo công việc
          </Button>
        )}
      </div>
      <div className="flex items-center gap-3 text-muted-foreground">
        <span>
          {visibleCount} / {tasks.tasks.length} công việc{filtered ? " (đang lọc)" : ""}
        </span>
        {selectedCount > 0 && <span>{selectedCount} đã chọn</span>}
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Tải lại công việc"
          onClick={() => void tasks.refetch()}
        >
          <RotateCw />
        </Button>
      </div>
    </div>
  );
}
