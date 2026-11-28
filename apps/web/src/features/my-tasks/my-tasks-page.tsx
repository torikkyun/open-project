import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { listMyTasks } from "@/api/endpoints/tasks";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export function MyTasksPage() {
  const query = useQuery({
    queryKey: ["my-tasks"],
    queryFn: () => listMyTasks(),
  });
  return (
    <main className="h-svh overflow-auto p-4 pt-14 sm:p-6 md:pt-6">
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
                    {task.project.project_key}-{task.task_number} · {task.title}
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
