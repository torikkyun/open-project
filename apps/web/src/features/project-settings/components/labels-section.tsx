import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";

import type { UUID } from "@/api/types/common";
import type { Label } from "@/api/types/projects";
import type { Task } from "@/api/types/tasks";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import {
  useCreateLabel,
  useDeleteLabel,
  useProjectLabels,
  useUpdateLabel,
} from "@/services/labels.service";
import { LabelRow } from "./label-row";

export function LabelsSection({
  projectId,
  tasks,
  usageReady,
  refreshUsage,
}: {
  projectId: UUID;
  tasks: Task[];
  usageReady: boolean;
  refreshUsage: () => Promise<Task[]>;
}) {
  const [name, setName] = useState("");
  const [color, setColor] = useState("#6b7280");
  const [checking, setChecking] = useState(false);
  const labels = useProjectLabels(projectId);
  const create = useCreateLabel(projectId);
  const update = useUpdateLabel(projectId);
  const remove = useDeleteLabel(projectId);
  const busy =
    checking || [create, update, remove].some((item) => item.isPending);
  const onError = (error: Error) =>
    toast.add({
      title: "Không thể thay đổi nhãn",
      description: error.message,
      type: "error",
    });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) return;
    create.mutate(
      { name: name.trim(), color },
      { onSuccess: () => setName(""), onError },
    );
  }

  async function deleteItem(label: Label) {
    if (!window.confirm(`Xóa nhãn "${label.name}"?`)) return;
    setChecking(true);
    try {
      const current = await refreshUsage();
      if (
        current.some((task) => task.labels.some((item) => item.id === label.id))
      ) {
        toast.add({
          title: "Không thể xoá nhãn đang được dùng",
          type: "error",
        });
      } else {
        remove.mutate(label.id, { onError });
      }
    } catch (error) {
      onError(
        error instanceof Error
          ? error
          : new Error("Không thể kiểm tra công việc."),
      );
    } finally {
      setChecking(false);
    }
  }

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="font-semibold">Nhãn</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Đổi tên rồi nhấn Enter hoặc rời ô để lưu. Số công việc bao gồm cả việc
          lưu trữ.
        </p>
      </div>
      {labels.error && (
        <Alert variant="destructive">
          <AlertDescription>{labels.error.message}</AlertDescription>
        </Alert>
      )}
      {labels.isPending && (
        <p className="text-sm text-muted-foreground">Đang tải nhãn...</p>
      )}
      {labels.data?.length === 0 && (
        <p className="text-sm text-muted-foreground">Chưa có nhãn nào.</p>
      )}
      {labels.data && (
        <div className="overflow-hidden rounded-xl border">
          <div className="hidden grid-cols-[minmax(220px,1fr)_112px_80px_44px] gap-3 border-b bg-muted/50 px-4 py-3 text-xs font-medium text-muted-foreground sm:grid">
            <span>TÊN NHÃN</span>
            <span>ĐANG DÙNG</span>
            <span>MÀU</span>
            <span />
          </div>
          {labels.data.map((label) => (
            <LabelRow
              key={label.id}
              label={label}
              count={
                tasks.filter((task) =>
                  task.labels.some((item) => item.id === label.id),
                ).length
              }
              usageReady={usageReady}
              busy={busy}
              onDelete={() => void deleteItem(label)}
              onUpdate={async (changes) => {
                try {
                  await update.mutateAsync({ id: label.id, changes });
                  return true;
                } catch (error) {
                  onError(
                    error instanceof Error
                      ? error
                      : new Error("Không thể cập nhật."),
                  );
                  return false;
                }
              }}
            />
          ))}
          <form
            onSubmit={submit}
            className="flex flex-wrap items-center gap-2 border-t bg-muted/30 p-3"
          >
            <Input
              aria-label="Tên nhãn mới"
              placeholder="Tên nhãn mới"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              maxLength={100}
              className="min-w-40 flex-1"
            />
            <Input
              type="color"
              aria-label="Màu nhãn mới"
              value={color}
              onChange={(event) => setColor(event.target.value)}
              className="w-12"
            />
            <Button type="submit" disabled={busy || !name.trim()}>
              <Plus data-icon="inline-start" />
              Thêm nhãn
            </Button>
          </form>
        </div>
      )}
    </section>
  );
}
