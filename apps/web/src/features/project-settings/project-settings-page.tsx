import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ProjectStatus } from "@/api/types/projects";
import type { UUID } from "@/api/types/common";
import { createStatus, deleteStatus, listStatuses, reorderStatuses, updateStatus } from "@/api/endpoints/statuses";
import { createLabel, deleteLabel, listLabels, updateLabel } from "@/api/endpoints/labels";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";

const categories: { value: ProjectStatus["category"]; label: string }[] = [
  { value: "backlog", label: "Chưa lên kế hoạch" },
  { value: "unstarted", label: "Chưa bắt đầu" },
  { value: "started", label: "Đang thực hiện" },
  { value: "completed", label: "Hoàn thành" },
  { value: "canceled", label: "Đã hủy" },
];

export function ProjectSettings({
  projectId,
  isOwner,
}: {
  projectId: UUID;
  isOwner: boolean;
}) {
  const client = useQueryClient();
  const [statusName, setStatusName] = useState("");
  const [statusCategory, setStatusCategory] =
    useState<ProjectStatus["category"]>("unstarted");
  const [statusColor, setStatusColor] = useState("#6b7280");
  const [labelName, setLabelName] = useState("");
  const [labelColor, setLabelColor] = useState("#6b7280");
  const statuses = useQuery({
    queryKey: ["project-statuses", projectId],
    queryFn: () => listStatuses(projectId),
  });
  const labels = useQuery({
    queryKey: ["project-labels", projectId],
    queryFn: () => listLabels(projectId),
  });
  const mutation = useMutation({
    mutationFn: (action: () => Promise<unknown>) => action(),
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ["project-statuses", projectId] }),
        client.invalidateQueries({ queryKey: ["project-labels", projectId] }),
        client.invalidateQueries({ queryKey: ["project-tasks", projectId] }),
        client.invalidateQueries({
          queryKey: ["project-filtered-tasks", projectId],
        }),
        client.invalidateQueries({ queryKey: ["my-tasks"] }),
        client.invalidateQueries({
          queryKey: ["project-archived-tasks", projectId],
        }),
      ]),
  });
  const error = statuses.error ?? labels.error ?? mutation.error;
  const options = statuses.data ?? [];
  function reorder(index: number, step: number) {
    const ids = options.map((item) => item.id);
    const next = index + step;
    if (next < 0 || next >= ids.length) return;
    [ids[index], ids[next]] = [ids[next], ids[index]];
    mutation.mutate(() => reorderStatuses(projectId, ids));
  }
  function rename(
    event: FormEvent<HTMLFormElement>,
    action: (name: string) => Promise<unknown>,
  ) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("name");
    if (typeof value === "string" && value.trim())
      mutation.mutate(() => action(value.trim()));
  }
  return (
    <div className="flex flex-col gap-8 overflow-auto p-4">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}
      <section className="flex flex-col gap-3">
        <h2 className="font-medium">Trạng thái</h2>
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
                    rename(event, (name) =>
                      updateStatus(projectId, status.id, { name }),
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
                  <Button
                    type="submit"
                    variant="outline"
                    disabled={mutation.isPending}
                  >
                    Lưu tên
                  </Button>
                </form>
                <NativeSelect
                  aria-label={`Nhóm trạng thái ${status.name}`}
                  value={status.category}
                  disabled={mutation.isPending}
                  onChange={(event) => {
                    const category = event.target
                      .value as ProjectStatus["category"];
                    mutation.mutate(() =>
                      updateStatus(projectId, status.id, { category }),
                    );
                  }}
                >
                  {categories.map((category) => (
                    <NativeSelectOption
                      key={category.value}
                      value={category.value}
                    >
                      {category.label}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
                <Input
                  type="color"
                  aria-label={`Màu trạng thái ${status.name}`}
                  value={status.color}
                  disabled={mutation.isPending}
                  onChange={(event) => {
                    const color = event.target.value;
                    mutation.mutate(() =>
                      updateStatus(projectId, status.id, { color }),
                    );
                  }}
                  className="w-12"
                />
                <Button
                  variant="outline"
                  disabled={index === 0 || mutation.isPending}
                  aria-label={`Đưa ${status.name} lên`}
                  onClick={() => reorder(index, -1)}
                >
                  Lên
                </Button>
                <Button
                  variant="outline"
                  disabled={index === options.length - 1 || mutation.isPending}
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
                  disabled={mutation.isPending}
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
                      mutation.mutate(() =>
                        deleteStatus(projectId, status.id, moveTo),
                      );
                  }}
                >
                  Xóa
                </Button>
              </>
            ) : (
              <p>
                {status.name} ·{" "}
                {
                  categories.find(
                    (category) => category.value === status.category,
                  )?.label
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
                mutation.mutate(
                  () =>
                    createStatus(projectId, {
                      name: statusName.trim(),
                      category: statusCategory,
                      color: statusColor,
                    }),
                  { onSuccess: () => setStatusName("") },
                );
            }}
          >
            <FieldGroup className="flex flex-wrap flex-row items-end">
              <Field className="w-auto">
                <FieldLabel htmlFor="status-name">
                  Tên trạng thái mới
                </FieldLabel>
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
              <Button
                type="submit"
                disabled={mutation.isPending || !statusName.trim()}
              >
                Thêm trạng thái
              </Button>
            </FieldGroup>
          </form>
        )}
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="font-medium">Nhãn</h2>
        {labels.isPending && <p>Đang tải nhãn...</p>}
        {labels.data?.map((label) => (
          <div
            key={label.id}
            className="flex flex-wrap items-center gap-2 border-b py-3"
          >
            <form
              className="flex items-center gap-2"
              onSubmit={(event) =>
                rename(event, (name) =>
                  updateLabel(projectId, label.id, { name }),
                )
              }
            >
              <Input
                name="name"
                aria-label={`Tên nhãn ${label.name}`}
                defaultValue={label.name}
                required
                maxLength={100}
              />
              <Button
                type="submit"
                variant="outline"
                disabled={mutation.isPending}
              >
                Lưu tên
              </Button>
            </form>
            <Input
              type="color"
              aria-label={`Màu nhãn ${label.name}`}
              value={label.color}
              className="w-12"
              disabled={mutation.isPending}
              onChange={(event) => {
                const color = event.target.value;
                mutation.mutate(() =>
                  updateLabel(projectId, label.id, { color }),
                );
              }}
            />
            <Button
              variant="destructive"
              disabled={mutation.isPending}
              onClick={() => {
                if (
                  window.confirm(`Xóa nhãn "${label.name}" khỏi mọi công việc?`)
                )
                  mutation.mutate(() => deleteLabel(projectId, label.id));
              }}
            >
              Xóa
            </Button>
          </div>
        ))}
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (labelName.trim())
              mutation.mutate(
                () =>
                  createLabel(projectId, {
                    name: labelName.trim(),
                    color: labelColor,
                  }),
                { onSuccess: () => setLabelName("") },
              );
          }}
        >
          <FieldGroup className="flex flex-wrap flex-row items-end">
            <Field className="w-auto">
              <FieldLabel htmlFor="label-name">Tên nhãn mới</FieldLabel>
              <Input
                id="label-name"
                value={labelName}
                maxLength={100}
                required
                onChange={(event) => setLabelName(event.target.value)}
              />
            </Field>
            <Field className="w-auto">
              <FieldLabel htmlFor="label-color">Màu</FieldLabel>
              <Input
                id="label-color"
                type="color"
                value={labelColor}
                onChange={(event) => setLabelColor(event.target.value)}
              />
            </Field>
            <Button
              type="submit"
              disabled={mutation.isPending || !labelName.trim()}
            >
              Thêm nhãn
            </Button>
          </FieldGroup>
        </form>
      </section>
    </div>
  );
}
