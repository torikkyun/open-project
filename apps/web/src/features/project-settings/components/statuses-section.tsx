import { useState, type FormEvent } from "react";

import type { UUID } from "@/api/types/common";
import type { ProjectStatus } from "@/api/types/projects";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import {
  useCreateStatus,
  useDeleteStatus,
  useProjectStatuses,
  useReorderStatuses,
  useUpdateStatus,
} from "@/services/statuses.service";

const categories: { value: ProjectStatus["category"]; label: string }[] = [
  { value: "backlog", label: "Chưa lên kế hoạch" },
  { value: "unstarted", label: "Chưa bắt đầu" },
  { value: "started", label: "Đang thực hiện" },
  { value: "completed", label: "Hoàn thành" },
  { value: "canceled", label: "Đã hủy" },
];

export function StatusesSection({
  projectId,
  isOwner,
}: {
  projectId: UUID;
  isOwner: boolean;
}) {
  const [statusName, setStatusName] = useState("");
  const [statusCategory, setStatusCategory] =
    useState<ProjectStatus["category"]>("unstarted");
  const [statusColor, setStatusColor] = useState("#6b7280");
  const statuses = useProjectStatuses(projectId);
  const createStatus = useCreateStatus(projectId);
  const updateStatus = useUpdateStatus(projectId);
  const deleteStatus = useDeleteStatus(projectId);
  const reorderStatuses = useReorderStatuses(projectId);
  const writes = [createStatus, updateStatus, deleteStatus, reorderStatuses];
  const busy = writes.some((mutation) => mutation.isPending);
  const error =
    statuses.error ?? writes.map((mutation) => mutation.error).find(Boolean);
  const options = statuses.data ?? [];

  function reorder(index: number, step: number) {
    const ids = options.map((item) => item.id);
    const next = index + step;
    if (next < 0 || next >= ids.length) return;
    [ids[index], ids[next]] = [ids[next], ids[index]];
    reorderStatuses.mutate(ids);
  }

  function submitName(
    event: FormEvent<HTMLFormElement>,
    apply: (name: string) => void,
  ) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("name");
    if (typeof value === "string" && value.trim()) apply(value.trim());
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-medium">Trạng thái</h2>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}
      {!isOwner && (
        <p className="text-sm text-muted-foreground">
          Chỉ chủ dự án có thể thay đổi trạng thái.
        </p>
      )}
      {statuses.isPending && <p>Đang tải trạng thái...</p>}
      {options.map((status, index) => (
        <div
          key={status.id}
          className="flex flex-wrap items-center gap-2 border-b py-3"
        >
          {isOwner ? (
            <>
              <form
                className="flex flex-wrap items-center gap-2"
                onSubmit={(event) =>
                  submitName(event, (name) =>
                    updateStatus.mutate({ id: status.id, changes: { name } }),
                  )
                }
              >
                <Input
                  name="name"
                  aria-label={`Tên trạng thái ${status.name}`}
                  defaultValue={status.name}
                  required
                  maxLength={100}
                />
                <Button type="submit" variant="outline" disabled={busy}>
                  Lưu tên
                </Button>
              </form>
              <NativeSelect
                aria-label={`Nhóm trạng thái ${status.name}`}
                value={status.category}
                disabled={busy}
                onChange={(event) => {
                  const category = event.target
                    .value as ProjectStatus["category"];
                  updateStatus.mutate({
                    id: status.id,
                    changes: { category },
                  });
                }}
              >
                {categories.map((category) => (
                  <NativeSelectOption key={category.value} value={category.value}>
                    {category.label}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              <Input
                type="color"
                aria-label={`Màu trạng thái ${status.name}`}
                value={status.color}
                disabled={busy}
                onChange={(event) => {
                  const color = event.target.value;
                  updateStatus.mutate({
                    id: status.id,
                    changes: { color },
                  });
                }}
                className="w-12"
              />
              <Button
                variant="outline"
                disabled={index === 0 || busy}
                aria-label={`Đưa ${status.name} lên`}
                onClick={() => reorder(index, -1)}
              >
                Lên
              </Button>
              <Button
                variant="outline"
                disabled={index === options.length - 1 || busy}
                aria-label={`Đưa ${status.name} xuống`}
                onClick={() => reorder(index, 1)}
              >
                Xuống
              </Button>
              <NativeSelect
                aria-label={`Chuyển công việc của ${status.name} sang`}
                defaultValue=""
                id={`move-${status.id}`}
              >
                <NativeSelectOption value="">Không chuyển</NativeSelectOption>
                {options
                  .filter((item) => item.id !== status.id)
                  .map((item) => (
                    <NativeSelectOption key={item.id} value={item.id}>
                      {item.name}
                    </NativeSelectOption>
                  ))}
              </NativeSelect>
              <Button
                variant="destructive"
                disabled={busy}
                onClick={() => {
                  const select = document.getElementById(
                    `move-${status.id}`,
                  ) as HTMLSelectElement | null;
                  const moveTo = select?.value || undefined;
                  if (
                    window.confirm(
                      `Xóa trạng thái "${status.name}"${moveTo ? " và chuyển công việc sang trạng thái đã chọn" : ""}?`,
                    )
                  )
                    deleteStatus.mutate({ id: status.id, moveTo });
                }}
              >
                Xóa
              </Button>
            </>
          ) : (
            <p>
              {status.name} ·{" "}
              {
                categories.find((category) => category.value === status.category)
                  ?.label
              }
            </p>
          )}
        </div>
      ))}
      {isOwner && (
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (statusName.trim())
              createStatus.mutate(
                {
                  name: statusName.trim(),
                  category: statusCategory,
                  color: statusColor,
                },
                { onSuccess: () => setStatusName("") },
              );
          }}
        >
          <FieldGroup className="flex flex-wrap flex-row items-end">
            <Field className="w-auto">
              <FieldLabel htmlFor="status-name">Tên trạng thái mới</FieldLabel>
              <Input
                id="status-name"
                value={statusName}
                maxLength={100}
                onChange={(event) => setStatusName(event.target.value)}
                required
              />
            </Field>
            <Field className="w-auto">
              <FieldLabel htmlFor="status-category">Nhóm</FieldLabel>
              <NativeSelect
                id="status-category"
                value={statusCategory}
                onChange={(event) =>
                  setStatusCategory(
                    event.target.value as ProjectStatus["category"],
                  )
                }
              >
                {categories.map((item) => (
                  <NativeSelectOption key={item.value} value={item.value}>
                    {item.label}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <Field className="w-auto">
              <FieldLabel htmlFor="status-color">Màu</FieldLabel>
              <Input
                id="status-color"
                type="color"
                value={statusColor}
                onChange={(event) => setStatusColor(event.target.value)}
              />
            </Field>
            <Button type="submit" disabled={busy || !statusName.trim()}>
              Thêm trạng thái
            </Button>
          </FieldGroup>
        </form>
      )}
    </section>
  );
}
