import type { ProjectTasksState } from "../../hooks/use-project-tasks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, RotateCw } from "lucide-react";

type QuickCreateTasks = Pick<
  ProjectTasksState,
  | "tasks"
  | "newTask"
  | "quickCreateOpen"
  | "setQuickCreateOpen"
  | "quickCreateTitle"
  | "setQuickCreateTitle"
  | "createPending"
  | "refetch"
>;

export function QuickCreateFooter({
  tasks,
  visibleCount,
  filtered,
  onSubmit,
  onRefetch,
  selectedCount = 0,
  hasMore = false,
  onOpen,
  createContext,
}: {
  tasks: QuickCreateTasks;
  visibleCount: number;
  filtered: boolean;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onRefetch?: () => void;
  selectedCount?: number;
  hasMore?: boolean;
  onOpen?: () => void;
  createContext?: string;
}) {
  return (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2 text-sm">
            {tasks.quickCreateOpen ? (
              <form
                className="flex min-w-0 flex-1 items-center gap-2"
                onSubmit={onSubmit}
              >
                {createContext && <span className="shrink-0 text-xs text-muted-foreground">{createContext}</span>}
                <Input
                  autoFocus
                  value={tasks.quickCreateTitle}
                  onChange={(event) =>
                    tasks.setQuickCreateTitle(event.target.value)
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Escape") tasks.setQuickCreateOpen(false);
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
                size="sm"
                onClick={() => {
                  onOpen?.();
                  tasks.setQuickCreateTitle("");
                  tasks.setQuickCreateOpen(true);
                }}
                disabled={tasks.newTask !== null}
              >
                <Plus data-icon="inline-start" />
                Tạo công việc
              </Button>
            )}
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span>
                {visibleCount} / {tasks.tasks.length} công việc{filtered ? " (đang lọc)" : ""}
                {hasMore ? " · bấm “Tải thêm” để xem tiếp" : ""}
              </span>
              {selectedCount > 0 && <span>{selectedCount} đã chọn</span>}
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Tải lại công việc"
                onClick={() => onRefetch ? onRefetch() : void tasks.refetch()}
              >
                <RotateCw />
              </Button>
            </div>
          </div>
  );
}
