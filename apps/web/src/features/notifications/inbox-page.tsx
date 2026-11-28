import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { Notification } from "@/api/types/notifications";
import { listNotifications, markAllNotificationsRead, markNotificationRead } from "@/api/endpoints/notifications";
import { useAuth } from "@/context/auth-provider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

const descriptions: Record<Notification["type"], string> = {
  assigned: "đã giao công việc cho bạn",
  mentioned: "đã nhắc đến bạn",
  commented: "đã bình luận",
  status_changed: "đã đổi trạng thái",
};

export function InboxPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [offset, setOffset] = useState(0);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const query = useQuery({
    queryKey: ["notifications", user?.id, offset, unreadOnly],
    queryFn: () => listNotifications(offset, unreadOnly),
    enabled: !!user,
  });
  const mutation = useMutation({
    mutationFn: (id: string | null) =>
      id ? markNotificationRead(id) : markAllNotificationsRead(),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["notifications", user?.id],
        }),
        queryClient.invalidateQueries({
          queryKey: ["notification-count", user?.id],
        }),
      ]),
  });

  return (
    <main className="h-svh overflow-auto p-4 pt-14 sm:p-6 md:pt-6">
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">Hộp thư</h1>
            <p className="text-sm text-muted-foreground">
              Thông báo về công việc của bạn.
            </p>
          </div>
          <Button
            variant="outline"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate(null)}
          >
            Đánh dấu tất cả đã đọc
          </Button>
        </header>
        <div className="flex gap-2">
          <Button
            aria-pressed={!unreadOnly}
            variant={unreadOnly ? "outline" : "secondary"}
            onClick={() => {
              setUnreadOnly(false);
              setOffset(0);
            }}
          >
            Tất cả
          </Button>
          <Button
            aria-pressed={unreadOnly}
            variant={unreadOnly ? "secondary" : "outline"}
            onClick={() => {
              setUnreadOnly(true);
              setOffset(0);
            }}
          >
            Chưa đọc
          </Button>
        </div>
        {mutation.error && (
          <Alert variant="destructive">
            <AlertDescription>{mutation.error.message}</AlertDescription>
          </Alert>
        )}
        {query.isPending ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner /> Đang tải thông báo...
          </p>
        ) : query.error ? (
          <Alert variant="destructive">
            <AlertDescription>{query.error.message}</AlertDescription>
          </Alert>
        ) : query.data.length === 0 ? (
          <p className="py-8 text-sm text-muted-foreground">
            Không có thông báo.
          </p>
        ) : (
          <ul className="flex flex-col">
            {query.data.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 border-b py-4"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="text-sm">
                    <strong>{item.actor?.full_name ?? "Hệ thống"}</strong>{" "}
                    {descriptions[item.type]}
                  </p>
                  <p className="text-sm">
                    {item.project.project_key}-{item.task.task_number} ·{" "}
                    {item.task.title}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {item.project.name} ·{" "}
                    {new Date(item.created_at).toLocaleString("vi-VN")}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {!item.read_at && <Badge>Chưa đọc</Badge>}
                  {!item.read_at && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={mutation.isPending}
                      onClick={() => mutation.mutate(item.id)}
                    >
                      Đánh dấu đã đọc
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    render={
                      <Link
                        to="/projects/$projectId/tasks/$taskId"
                        params={{
                          projectId: item.project_id,
                          taskId: item.task_id,
                        }}
                      />
                    }
                  >
                    Mở công việc
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            disabled={offset === 0 || query.isFetching}
            onClick={() => setOffset((value) => Math.max(0, value - 50))}
          >
            Trang trước
          </Button>
          <span className="text-sm text-muted-foreground">
            Trang {offset / 50 + 1}
          </span>
          <Button
            variant="outline"
            disabled={query.isFetching || (query.data?.length ?? 0) < 50}
            onClick={() => setOffset((value) => value + 50)}
          >
            Trang sau
          </Button>
        </div>
      </div>
    </main>
  );
}
