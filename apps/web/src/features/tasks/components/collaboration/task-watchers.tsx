import type { UUID } from "@/api/types/common";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/auth-provider";
import {
  useTaskWatchers,
  useUpdateTaskWatcher,
} from "@/services/collaboration.service";

export function TaskWatchers({
  projectId,
  taskId,
}: {
  projectId: UUID;
  taskId: UUID;
}) {
  const { user } = useAuth();
  const watchers = useTaskWatchers(projectId, taskId);
  const updateWatcher = useUpdateTaskWatcher(projectId, taskId);
  const subscribed =
    watchers.data?.find((watcher) => watcher.user.id === user?.id)
      ?.subscribed ?? false;
  const error = watchers.error ?? updateWatcher.error;

  return (
    <section className="flex flex-col gap-3">
      <h3 className="font-medium">Theo dõi</h3>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}
      <p className="text-sm text-muted-foreground">
        {watchers.data
          ?.filter((item) => item.subscribed)
          .map((item) => item.user.full_name)
          .join(", ") || "Chưa có người theo dõi."}
      </p>
      <Button
        variant="outline"
        className="self-start"
        disabled={
          updateWatcher.isPending || watchers.isPending || !!watchers.error
        }
        onClick={() => updateWatcher.mutate(!subscribed)}
      >
        {subscribed ? "Ngừng theo dõi" : "Theo dõi"}
      </Button>
    </section>
  );
}
