import type { TaskFeedItem } from "@/api/types/tasks";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { eventLabels } from "../../utils/activity";

export function TaskActivityPanel({
  entries,
  pending,
  error,
}: {
  entries: TaskFeedItem[];
  pending: boolean;
  error: Error | null;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-compact font-medium">Hoạt động</h3>
        <span className="text-meta text-muted-foreground">
          {entries.length} cập nhật
        </span>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}

      {pending ? (
        <p className="text-sm text-muted-foreground">Đang tải hoạt động...</p>
      ) : entries.length ? (
        <ol className="flex flex-col">
          {entries.map((item, index) => {
            const event = item.event;
            if (!event) return null;
            return (
              <li
                key={item.id}
                className={
                  index < entries.length - 1
                    ? "border-b border-border/50 py-2"
                    : "py-2"
                }
              >
                <p className="text-compact leading-5 text-foreground/85">
                  <span className="font-medium text-foreground">
                    {event.actor.full_name}
                  </span>{" "}
                  {eventLabels[event.kind] ?? event.kind}
                </p>
                <p className="text-meta tabular-nums text-muted-foreground">
                  {new Date(item.created_at).toLocaleString("vi-VN")}
                </p>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="text-sm text-muted-foreground">Chưa có hoạt động.</p>
      )}
    </div>
  );
}
