import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { TaskPriority, UUID } from "@/api/types/common";
import type { ViewFilters } from "@/api/types/projects";
import { createView, deleteView, listViews, updateView } from "@/api/endpoints/views";
import { listStatuses } from "@/api/endpoints/statuses";
import { listLabels } from "@/api/endpoints/labels";
import { listMembers } from "@/api/endpoints/members";
import { listAllTasks, listTasks } from "@/api/endpoints/tasks";
import { useAuth } from "@/context/auth-provider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { SavedViewLayout } from "./components/saved-view-layouts";
import { ViewTypeControl, type ViewType } from "./components/view-type-control";

const priorities: { value: TaskPriority; label: string }[] = [
  { value: "none", label: "Không" },
  { value: "low", label: "Thấp" },
  { value: "medium", label: "Trung bình" },
  { value: "high", label: "Cao" },
  { value: "highest", label: "Khẩn cấp" },
];

function dateTimeInput(value: string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

export function ProjectViews({
  projectId,
  projectKey,
  isOwner,
}: {
  projectId: UUID;
  projectKey: string;
  isOwner: boolean;
}) {
  const { user } = useAuth();
  const client = useQueryClient();
  const [filters, setFilters] = useState<ViewFilters>({});
  const [viewId, setViewId] = useState("");
  const [viewType, setViewType] = useState<ViewType>("list");
  const [name, setName] = useState("");
  const [selectedName, setSelectedName] = useState("");
  const [isPrivate, setPrivate] = useState(false);
  const [offset, setOffset] = useState(0);
  const views = useQuery({
    queryKey: ["project-views", projectId],
    queryFn: () => listViews(projectId),
  });
  const statuses = useQuery({
    queryKey: ["project-statuses", projectId],
    queryFn: () => listStatuses(projectId),
  });
  const labels = useQuery({
    queryKey: ["project-labels", projectId],
    queryFn: () => listLabels(projectId),
  });
  const members = useQuery({
    queryKey: ["project-members", projectId],
    queryFn: () => listMembers(projectId),
  });
  const tasks = useQuery({
    queryKey: [
      "project-filtered-tasks",
      projectId,
      filters,
      viewType === "list" ? offset : "all",
    ],
    queryFn: () =>
      viewType === "list"
        ? listTasks(projectId, { filters, offset, limit: 50 })
        : listAllTasks(projectId, false, filters),
  });
  const mutation = useMutation({
    mutationFn: (action: () => Promise<unknown>) => action(),
    onSuccess: () =>
      client.invalidateQueries({ queryKey: ["project-views", projectId] }),
  });
  const selected = views.data?.find((view) => view.id === viewId);
  const canEdit = selected && (selected.created_by === user?.id || isOwner);
  const error =
    views.error ??
    statuses.error ??
    labels.error ??
    members.error ??
    tasks.error ??
    mutation.error;
  const change = (next: ViewFilters) => {
    setFilters(next);
    setOffset(0);
  };
  const toggle = (
    values: string[] | undefined,
    value: string,
    checked: boolean,
  ) =>
    checked
      ? [...(values ?? []), value]
      : (values ?? []).filter((id) => id !== value);

  return (
    <section className="flex flex-col gap-5 overflow-auto p-4">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="saved-view">Bộ lọc đã lưu</FieldLabel>
          <NativeSelect
            id="saved-view"
            value={viewId}
            onChange={(event) => {
              const view = views.data?.find(
                (item) => item.id === event.target.value,
              );
              setViewId(event.target.value);
              setSelectedName(view?.name ?? "");
              setViewType(view?.view_type ?? "list");
              change(view?.filters ?? {});
            }}
          >
            <NativeSelectOption value="">Bộ lọc mới</NativeSelectOption>
            {views.data?.map((view) => (
              <NativeSelectOption key={view.id} value={view.id}>
                {view.name}
                {view.is_private ? " (riêng tư)" : ""}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel>Kiểu hiển thị</FieldLabel>
          <ViewTypeControl
            value={viewType}
            onChange={(value) => {
              setViewType(value);
              setOffset(0);
            }}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="view-search">Tìm công việc</FieldLabel>
          <Input
            id="view-search"
            maxLength={200}
            value={filters.q ?? ""}
            onChange={(event) => change({ ...filters, q: event.target.value })}
          />
        </Field>
        <FieldSet>
          <FieldLegend>Trạng thái</FieldLegend>
          <div className="flex flex-wrap gap-4">
            {statuses.data?.map((status) => (
              <label key={status.id} className="flex items-center gap-2">
                <Checkbox
                  checked={filters.status_ids?.includes(status.id) ?? false}
                  onCheckedChange={(checked) =>
                    change({
                      ...filters,
                      status_ids: toggle(
                        filters.status_ids,
                        status.id,
                        checked,
                      ),
                    })
                  }
                />
                {status.name}
              </label>
            ))}
          </div>
        </FieldSet>
        <FieldSet>
          <FieldLegend>Nhãn</FieldLegend>
          <div className="flex flex-wrap gap-4">
            {labels.data?.map((label) => (
              <label key={label.id} className="flex items-center gap-2">
                <Checkbox
                  checked={filters.label_ids?.includes(label.id) ?? false}
                  onCheckedChange={(checked) =>
                    change({
                      ...filters,
                      label_ids: toggle(filters.label_ids, label.id, checked),
                    })
                  }
                />
                {label.name}
              </label>
            ))}
          </div>
        </FieldSet>
        <FieldSet>
          <FieldLegend>Người thực hiện</FieldLegend>
          <div className="flex flex-wrap gap-4">
            {members.data?.map((member) => (
              <label key={member.id} className="flex items-center gap-2">
                <Checkbox
                  checked={filters.assignee_ids?.includes(member.id) ?? false}
                  onCheckedChange={(checked) =>
                    change({
                      ...filters,
                      assignee_ids: toggle(
                        filters.assignee_ids,
                        member.id,
                        checked,
                      ),
                    })
                  }
                />
                {member.full_name}
              </label>
            ))}
            <label className="flex items-center gap-2">
              <Checkbox
                checked={filters.unassigned ?? false}
                onCheckedChange={(checked) =>
                  change({ ...filters, unassigned: checked })
                }
              />
              Chưa phân công
            </label>
          </div>
        </FieldSet>
        <FieldSet>
          <FieldLegend>Ưu tiên</FieldLegend>
          <div className="flex flex-wrap gap-4">
            {priorities.map((priority) => (
              <label key={priority.value} className="flex items-center gap-2">
                <Checkbox
                  checked={
                    filters.priorities?.includes(priority.value) ?? false
                  }
                  onCheckedChange={(checked) =>
                    change({
                      ...filters,
                      priorities: checked
                        ? [...(filters.priorities ?? []), priority.value]
                        : (filters.priorities ?? []).filter(
                            (item) => item !== priority.value,
                          ),
                    })
                  }
                />
                {priority.label}
              </label>
            ))}
          </div>
        </FieldSet>
        <Field>
          <FieldLabel htmlFor="view-due">Hạn chót</FieldLabel>
          <NativeSelect
            id="view-due"
            value={filters.due ?? ""}
            onChange={(event) =>
              change({
                ...filters,
                due: (event.target.value || null) as ViewFilters["due"],
              })
            }
          >
            <NativeSelectOption value="">Tất cả</NativeSelectOption>
            <NativeSelectOption value="overdue">Quá hạn</NativeSelectOption>
            <NativeSelectOption value="today">Hôm nay</NativeSelectOption>
            <NativeSelectOption value="week">Tuần này</NativeSelectOption>
            <NativeSelectOption value="none">Không có hạn</NativeSelectOption>
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="view-due-from">Hạn từ</FieldLabel>
          <Input
            id="view-due-from"
            type="datetime-local"
            value={dateTimeInput(filters.due_from)}
            onChange={(event) =>
              change({
                ...filters,
                due_from: event.target.value
                  ? new Date(event.target.value).toISOString()
                  : null,
              })
            }
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="view-due-to">Hạn đến</FieldLabel>
          <Input
            id="view-due-to"
            type="datetime-local"
            value={dateTimeInput(filters.due_to)}
            onChange={(event) =>
              change({
                ...filters,
                due_to: event.target.value
                  ? new Date(event.target.value).toISOString()
                  : null,
              })
            }
          />
        </Field>
        <label className="flex items-center gap-2">
          <Checkbox
            checked={filters.include_archived ?? false}
            onCheckedChange={(checked) =>
              change({ ...filters, include_archived: checked })
            }
          />
          Gồm công việc lưu trữ
        </label>
      </FieldGroup>
      {canEdit && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const nextName = selectedName.trim();
            if (nextName && nextName !== selected.name) {
              mutation.mutate(() =>
                updateView(projectId, selected.id, { name: nextName }),
              );
            }
          }}
        >
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="saved-view-name">
                Đổi tên bộ lọc đã lưu
              </FieldLabel>
              <Input
                id="saved-view-name"
                maxLength={80}
                value={selectedName}
                onChange={(event) => setSelectedName(event.target.value)}
              />
            </Field>
            <Button
              className="self-start"
              type="submit"
              variant="outline"
              disabled={
                mutation.isPending ||
                !selectedName.trim() ||
                selectedName.trim() === selected.name
              }
            >
              Đổi tên
            </Button>
          </FieldGroup>
        </form>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <Field className="w-auto">
          <FieldLabel htmlFor="view-name">Tên bộ lọc mới</FieldLabel>
          <Input
            id="view-name"
            maxLength={80}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </Field>
        <label className="flex items-center gap-2">
          <Checkbox checked={isPrivate} onCheckedChange={setPrivate} />
          Riêng tư
        </label>
        <Button
          disabled={!name.trim() || mutation.isPending}
          onClick={() =>
            mutation.mutate(
              () =>
                createView(projectId, {
                  name: name.trim(),
                  view_type: viewType,
                  filters,
                  is_private: isPrivate,
                }),
              { onSuccess: () => setName("") },
            )
          }
        >
          Lưu bộ lọc mới
        </Button>
        {canEdit && (
          <Button
            variant="outline"
            disabled={mutation.isPending}
            onClick={() =>
              mutation.mutate(() =>
                updateView(projectId, selected.id, {
                  filters,
                  view_type: viewType,
                }),
              )
            }
          >
            Cập nhật bộ lọc và kiểu hiển thị
          </Button>
        )}
        {canEdit && (
          <Button
            variant="destructive"
            disabled={mutation.isPending}
            onClick={() => {
              if (window.confirm(`Xóa bộ lọc "${selected.name}"?`))
                mutation.mutate(() => deleteView(projectId, selected.id), {
                  onSuccess: () => {
                    setViewId("");
                    setViewType("list");
                    change({});
                  },
                });
            }}
          >
            Xóa bộ lọc
          </Button>
        )}
      </div>
      <h2 className="font-medium">Kết quả</h2>
      {tasks.isPending || (viewType === "board" && statuses.isPending) ? (
        <p>Đang tải công việc...</p>
      ) : tasks.error ||
        (viewType === "board" && statuses.error) ? null : viewType === "list" &&
        tasks.data?.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Không có công việc phù hợp.
        </p>
      ) : viewType !== "list" && tasks.data ? (
        <SavedViewLayout
          type={viewType}
          tasks={tasks.data}
          statuses={statuses.data ?? []}
          projectId={projectId}
          projectKey={projectKey}
        />
      ) : (
        <ul>
          {tasks.data?.map((task) => (
            <li
              key={task.id}
              className="flex items-center justify-between gap-3 border-b py-3"
            >
              <span>
                {projectKey}-{task.task_number} · {task.title}
                {task.archived_at ? " (đã lưu trữ)" : ""}
              </span>
              <Button
                variant="outline"
                render={
                  <Link
                    to="/projects/$projectId/tasks/$taskId"
                    params={{ projectId, taskId: task.id }}
                  />
                }
              >
                Mở
              </Button>
            </li>
          ))}
        </ul>
      )}
      {viewType === "list" && (
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            disabled={offset === 0 || tasks.isFetching}
            onClick={() => setOffset((value) => Math.max(0, value - 50))}
          >
            Trang trước
          </Button>
          <span>Trang {offset / 50 + 1}</span>
          <Button
            variant="outline"
            disabled={tasks.isFetching || (tasks.data?.length ?? 0) < 50}
            onClick={() => setOffset((value) => value + 50)}
          >
            Trang sau
          </Button>
        </div>
      )}
    </section>
  );
}
