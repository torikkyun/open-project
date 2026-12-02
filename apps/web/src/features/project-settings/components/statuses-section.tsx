import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";

import type { UUID } from "@/api/types/common";
import type { ProjectStatus } from "@/api/types/projects";
import type { Task } from "@/api/types/tasks";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { toast } from "@/components/ui/toast";
import {
  useCreateStatus,
  useDeleteStatus,
  useProjectStatuses,
  useReorderStatuses,
  useUpdateStatus,
} from "@/services/statuses.service";
import { StatusRow } from "./status-row";
import { categories } from "./status-categories";

export function StatusesSection({
  projectId,
  isOwner,
  tasks,
  usageReady,
  refreshUsage,
}: {
  projectId: UUID;
  isOwner: boolean;
  tasks: Task[];
  usageReady: boolean;
  refreshUsage: () => Promise<Task[]>;
}) {
  const [name, setName] = useState("");
  const [category, setCategory] =
    useState<ProjectStatus["category"]>("unstarted");
  const [color, setColor] = useState("#6b7280");
  const [checking, setChecking] = useState(false);
  const statuses = useProjectStatuses(projectId);
  const create = useCreateStatus(projectId);
  const update = useUpdateStatus(projectId);
  const remove = useDeleteStatus(projectId);
  const reorder = useReorderStatuses(projectId);
  const busy =
    checking ||
    [create, update, remove, reorder].some((item) => item.isPending);
  const options = statuses.data ?? [];
  const onError = (error: Error) =>
    toast.add({
      title: "Không thể thay đổi trạng thái",
      description: error.message,
      type: "error",
    });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) return;
    create.mutate(
      { name: name.trim(), category, color },
      {
        onSuccess: () => setName(""),
        onError,
      },
    );
  }

  function move(index: number, step: number) {
    const ids = options.map((item) => item.id);
    const next = index + step;
    if (next < 0 || next >= ids.length) return;
    [ids[index], ids[next]] = [ids[next], ids[index]];
    reorder.mutate(ids, { onError });
  }

  async function deleteItem(status: ProjectStatus) {
    if (!window.confirm(`Xóa trạng thái "${status.name}"?`)) return;
    setChecking(true);
    try {
      const current = await refreshUsage();
      if (current.some((task) => task.status_id === status.id)) {
        toast.add({
          title: "Không thể xoá trạng thái đang được dùng",
          type: "error",
        });
      } else {
        remove.mutate({ id: status.id }, { onError });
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
        <h2 className="font-semibold">Trạng thái</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Đổi tên rồi nhấn Enter hoặc rời ô để lưu; dùng nút lên/xuống để đổi
          thứ tự. Số công việc bao gồm cả việc lưu trữ.
        </p>
      </div>
      {!isOwner && (
        <p className="text-sm text-muted-foreground">
          Chỉ chủ dự án có thể thay đổi trạng thái.
        </p>
      )}
      {statuses.error && (
        <Alert variant="destructive">
          <AlertDescription>{statuses.error.message}</AlertDescription>
        </Alert>
      )}
      {statuses.isPending && (
        <p className="text-sm text-muted-foreground">Đang tải trạng thái...</p>
      )}
      {statuses.data && options.length === 0 && (
        <p className="text-sm text-muted-foreground">Chưa có trạng thái nào.</p>
      )}
      {statuses.data && (
        <div className="overflow-hidden rounded-xl border">
          <div className="hidden grid-cols-[minmax(190px,1.4fr)_minmax(150px,1fr)_112px_144px] gap-3 border-b bg-muted/50 px-4 py-3 text-xs font-medium text-muted-foreground sm:grid">
            <span>TÊN TRẠNG THÁI</span>
            <span>NHÓM</span>
            <span>ĐANG DÙNG</span>
            <span className="text-right">THỨ TỰ</span>
          </div>
          {options.map((status, index) => (
            <StatusRow
              key={status.id}
              status={status}
              count={
                tasks.filter((task) => task.status_id === status.id).length
              }
              usageReady={usageReady}
              canEdit={isOwner}
              busy={busy}
              index={index}
              total={options.length}
              onMove={(step) => move(index, step)}
              onDelete={() => void deleteItem(status)}
              onUpdate={async (changes) => {
                try {
                  await update.mutateAsync({ id: status.id, changes });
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
          {isOwner && (
            <form
              onSubmit={submit}
              className="flex flex-wrap items-center gap-2 border-t bg-muted/30 p-3"
            >
              <Input
                aria-label="Tên trạng thái mới"
                placeholder="Tên trạng thái mới"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={100}
                required
                className="min-w-40 flex-1"
              />
              <NativeSelect
                aria-label="Nhóm trạng thái mới"
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value as ProjectStatus["category"])
                }
              >
                {categories.map((item) => (
                  <NativeSelectOption key={item.value} value={item.value}>
                    {item.label}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              <Input
                type="color"
                aria-label="Màu trạng thái mới"
                value={color}
                onChange={(event) => setColor(event.target.value)}
                className="w-12"
              />
              <Button type="submit" disabled={busy || !name.trim()}>
                <Plus data-icon="inline-start" />
                Thêm trạng thái
              </Button>
            </form>
          )}
        </div>
      )}
    </section>
  );
}
