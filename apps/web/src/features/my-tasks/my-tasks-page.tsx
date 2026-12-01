import { Link } from "@tanstack/react-router";
import { useMyTasks, useTaskCodes } from "@/services/tasks.service";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { taskCodeFor } from "@/utils/task-code";

export function MyTasksPage() {
  const query = useMyTasks();
  const codes = useTaskCodes(
    query.data?.map((task) => task.project) ?? [],
  );
  return (
    <main className="h-full overflow-auto p-4 sm:p-6">
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <h1 className="text-2xl font-semibold">Việc của tôi</h1>
        {query.isPending ? (
          <p>Đang tải công việc...</p>
        ) : query.error ? (
          <Alert variant="destructive">
            <AlertDescription>{query.error.message}</AlertDescription>
          </Alert>
        ) : query.data.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Không có công việc được giao.
          </p>
        ) : (
          <ul>
            {query.data.map((task) => (
              <li
                key={task.id}
                className="flex items-center justify-between gap-3 border-b py-4"
              >
                <div>
                  <p>
                    {taskCodeFor(codes, task, task.project.project_key)} ·{" "}
                    {task.title}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {task.project.name}
                    {task.due_at
                      ? ` · Hạn ${new Date(task.due_at).toLocaleDateString("vi-VN")}`
                      : ""}
                  </p>
                </div>
                <Button
                  variant="outline"
                  render={
                    <Link
                      to="/projects/$projectId/tasks/$taskId"
                      params={{ projectId: task.project_id, taskId: task.id }}
                    />
                  }
                >
                  Mở
                </Button>
              </li>
            ))}
          </ul>
        )}
        {query.data?.length === 100 && (
          <p className="text-sm text-muted-foreground">
            Hiển thị 100 công việc đầu tiên.
          </p>
        )}
      </div>
    </main>
  );
}
