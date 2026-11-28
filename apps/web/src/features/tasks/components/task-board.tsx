import { useDeferredValue, useMemo, useState } from "react";
import { RotateCw } from "lucide-react";
import type { Task } from "@/api/types/tasks";
import type { UUID } from "@/api/types/common";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { UserAvatar } from "@/components/common/user-avatar";
import { useProjectTasks } from "../hooks/use-project-tasks";
import { QueryMessage } from "@/components/common/query-message";
import { TaskDetailSheet } from "./detail/task-detail-sheet";
import { TaskStatusMenu } from "./task-meta";

function dueText(value: string) {
  return new Date(value).toLocaleDateString("vi-VN");
}

export function ProjectTaskBoard({
  projectId,
  projectKey,
}: {
  projectId: UUID;
  projectKey: string;
}) {
  const taskData = useProjectTasks(projectId);
  const [search, setSearch] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [detailTaskId, setDetailTaskId] = useState<UUID | null>(null);
  const normalizedSearch = useDeferredValue(search).trim().toLocaleLowerCase();
  const { tasks, statuses, members, membersById, updateTask } = taskData;

  const visibleTasks = useMemo(
    () =>
      tasks.filter(
        (task) =>
          (!normalizedSearch ||
            task.title.toLocaleLowerCase().includes(normalizedSearch)) &&
          (assigneeFilter === "all" ||
            (assigneeFilter === "unassigned"
              ? task.assignee_id === null
              : task.assignee_id === assigneeFilter)),
      ),
    [tasks, normalizedSearch, assigneeFilter],
  );
  const tasksById = useMemo(
    () =>
      new Map<UUID, Task>(tasks.map((task): [UUID, Task] => [task.id, task])),
    [tasks],
  );

  const detailTask = detailTaskId ? (tasksById.get(detailTaskId) ?? null) : null;
  const detailParentTask = detailTask?.parent_task_id
    ? (tasksById.get(detailTask.parent_task_id) ?? null)
    : null;

  if (taskData.isPending || taskData.error) {
    return <QueryMessage error={taskData.error} pending={taskData.isPending} />;
  }

  function changeStatus(task: Task, status_id: UUID) {
    if (task.status_id !== status_id) updateTask(task.id, { status_id });
  }

  return (
    <section className="flex min-h-0 min-w-0 max-w-full flex-1 flex-col gap-2 overflow-hidden rounded-lg border bg-background p-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Tìm công việc"
          aria-label="Tìm công việc"
          className="h-7 min-w-44 flex-1 border-transparent bg-transparent px-1.5 text-sm shadow-none hover:border-input focus-visible:border-ring sm:max-w-xs"
        />
        <NativeSelect
          value={assigneeFilter}
          onChange={(event) => setAssigneeFilter(event.target.value)}
          aria-label="Lọc theo người thực hiện"
          className="h-7 w-auto min-w-0 border-transparent bg-transparent text-xs shadow-none"
        >
          <NativeSelectOption value="all">
            Tất cả người thực hiện
          </NativeSelectOption>
          <NativeSelectOption value="unassigned">
            Chưa phân công
          </NativeSelectOption>
          {members.map((member) => (
            <NativeSelectOption key={member.id} value={member.id}>
              {member.full_name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>

      {taskData.updateError && (
        <Alert variant="destructive">
          <AlertDescription>{taskData.updateError.message}</AlertDescription>
        </Alert>
      )}

      <div className="min-h-0 min-w-0 flex-1 overflow-auto">
        <div className="flex min-w-0 items-start gap-3">
          {statuses.map((column) => {
            const columnTasks = visibleTasks.filter(
              (task) => task.status_id === column.id,
            );
            return (
              <Card
                key={column.id}
                aria-label={column.name}
                className="min-h-64 w-72 shrink-0 gap-0 overflow-visible border-border/70 bg-muted/30 py-0 ring-1 ring-foreground/5"
                onDragOver={(event) => {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  const task = tasksById.get(
                    event.dataTransfer.getData("text/plain"),
                  );
                  if (task) changeStatus(task, column.id);
                }}
              >
                <CardHeader className="sticky top-0 z-10 flex flex-row items-center justify-between gap-2 border-b bg-muted/70 px-3 py-2 backdrop-blur">
                  <CardTitle className="text-sm font-medium">
                    {column.name}
                  </CardTitle>
                  <Badge variant="secondary" className="tabular-nums">
                    {columnTasks.length}
                  </Badge>
                </CardHeader>
                <CardContent className="flex flex-col gap-2 p-2">
                  {columnTasks.map((task) => {
                    const parent = task.parent_task_id
                      ? tasksById.get(task.parent_task_id)
                      : undefined;
                    const assignee = task.assignee_id
                      ? membersById.get(task.assignee_id)
                      : undefined;
                    return (
                      <Card
                        key={task.id}
                        draggable
                        size="sm"
                        onDragStart={(event) => {
                          event.dataTransfer.setData("text/plain", task.id);
                          event.dataTransfer.effectAllowed = "move";
                        }}
                        onClick={(event) => {
                          if (
                            (event.target as HTMLElement).closest(
                              "button, a, input",
                            )
                          ) {
                            return;
                          }
                          setDetailTaskId(task.id);
                        }}
                        className="cursor-grab gap-2 border-border/70 bg-background py-2 ring-1 ring-foreground/5 transition-shadow hover:ring-foreground/15 active:cursor-grabbing"
                      >
                        <CardContent className="flex flex-col gap-1.5 px-2.5">
                          {parent && (
                            <p className="truncate text-xs text-muted-foreground">
                              {parent.title}
                            </p>
                          )}
                          <div className="flex items-start justify-between gap-1">
                            <h3 className="line-clamp-2 min-w-0 text-sm font-medium">
                              {task.title}
                            </h3>
                            <TaskStatusMenu
                              status={task.status_id}
                              statuses={statuses}
                              title={task.title}
                              onChange={(status) => changeStatus(task, status)}
                            />
                          </div>
                          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                            <span className="flex min-w-0 items-center gap-1.5">
                              <UserAvatar user={assignee} />
                              <span className="truncate">
                                {assignee?.full_name ?? "Chưa giao"}
                              </span>
                            </span>
                            {task.due_at && (
                              <span className="shrink-0 tabular-nums">
                                {dueText(task.due_at)}
                              </span>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                  {columnTasks.length === 0 && (
                    <p className="py-6 text-center text-xs text-muted-foreground">
                      Chưa có công việc
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2 text-xs text-muted-foreground">
        <span>
          {visibleTasks.length} / {tasks.length} công việc
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Tải lại công việc"
          onClick={() => void taskData.refetch()}
        >
          <RotateCw />
        </Button>
      </div>
      <TaskDetailSheet
        projectId={projectId}
        projectKey={projectKey}
        task={detailTask}
        parentTask={detailParentTask}
        members={members}
        membersById={membersById}
        updateTask={updateTask}
        onClose={() => setDetailTaskId(null)}
        error={taskData.updateError}
      />
    </section>
  );
}
