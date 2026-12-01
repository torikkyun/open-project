import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import type { UUID } from "@/api/types/common";
import type { ProjectView, ViewFilters } from "@/api/types/projects";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/auth-provider";
import { useProjectLabels } from "@/services/labels.service";
import { useProjectMembers } from "@/services/members.service";
import { useProjectStatuses } from "@/services/statuses.service";
import { useProjectTasks } from "@/services/tasks.service";
import {
  useCreateView,
  useDeleteView,
  useProjectViews,
  useUpdateView,
  useViewTasks,
} from "@/services/views.service";
import { buildTaskCodes, taskCodeFor } from "@/utils/task-code";
import { SavedViewActions } from "./components/saved-view-actions";
import { SavedViewLayout } from "./components/saved-view-layout";
import { ViewFilterForm } from "./components/view-filter-form";
import type { ViewType } from "./components/view-type-control";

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
  const [filters, setFilters] = useState<ViewFilters>({});
  const [viewId, setViewId] = useState("");
  const [viewType, setViewType] = useState<ViewType>("list");
  const [name, setName] = useState("");
  const [selectedName, setSelectedName] = useState("");
  const [isPrivate, setPrivate] = useState(false);
  const [offset, setOffset] = useState(0);
  const views = useProjectViews(projectId);
  const statuses = useProjectStatuses(projectId);
  const labels = useProjectLabels(projectId);
  const members = useProjectMembers(projectId);
  const tasks = useViewTasks({ projectId, filters, viewType, offset });
  const projectTasks = useProjectTasks(projectId);
  const codes = useMemo(
    () => buildTaskCodes(projectTasks.data ?? [], projectKey),
    [projectTasks.data, projectKey],
  );
  const createView = useCreateView(projectId);
  const updateView = useUpdateView(projectId);
  const deleteView = useDeleteView(projectId);
  const writes = [createView, updateView, deleteView];
  const busy = writes.some((mutation) => mutation.isPending);
  const selected = views.data?.find((view) => view.id === viewId);
  const canEdit = !!selected && (selected.created_by === user?.id || isOwner);
  const error =
    views.error ??
    statuses.error ??
    labels.error ??
    members.error ??
    tasks.error ??
    projectTasks.error ??
    writes.map((mutation) => mutation.error).find(Boolean);

  function change(next: ViewFilters) {
    setFilters(next);
    setOffset(0);
  }

  function selectView(view: ProjectView | undefined) {
    setViewId(view?.id ?? "");
    setSelectedName(view?.name ?? "");
    setViewType(view?.view_type ?? "list");
    change(view?.filters ?? {});
  }

  return (
    <section className="flex flex-col gap-5 overflow-auto p-4">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}
      <ViewFilterForm
        views={views.data ?? []}
        viewId={viewId}
        onSelectView={selectView}
        viewType={viewType}
        onViewTypeChange={(next) => {
          setViewType(next);
          setOffset(0);
        }}
        filters={filters}
        onChange={change}
        statuses={statuses.data ?? []}
        labels={labels.data ?? []}
        members={members.data ?? []}
      />
      <SavedViewActions
        selected={selected}
        canEdit={canEdit}
        busy={busy}
        selectedName={selectedName}
        onSelectedNameChange={setSelectedName}
        name={name}
        onNameChange={setName}
        isPrivate={isPrivate}
        onPrivateChange={setPrivate}
        onRename={() => {
          if (!selected) return;
          const nextName = selectedName.trim();
          if (nextName && nextName !== selected.name) {
            updateView.mutate({ id: selected.id, changes: { name: nextName } });
          }
        }}
        onCreate={() =>
          createView.mutate(
            {
              name: name.trim(),
              view_type: viewType,
              filters,
              is_private: isPrivate,
            },
            { onSuccess: () => setName("") },
          )
        }
        onUpdate={() => {
          if (!selected) return;
          updateView.mutate({
            id: selected.id,
            changes: { filters, view_type: viewType },
          });
        }}
        onDelete={() => {
          if (!selected) return;
          if (window.confirm(`Xóa bộ lọc "${selected.name}"?`))
            deleteView.mutate(selected.id, {
              onSuccess: () => {
                setViewId("");
                setViewType("list");
                change({});
              },
            });
        }}
      />
      <h2 className="font-medium">Kết quả</h2>
      {tasks.isPending ||
      projectTasks.isPending ||
      (viewType === "board" && statuses.isPending) ? (
        <p>Đang tải công việc...</p>
      ) : tasks.error || (viewType === "board" && statuses.error) ? null : viewType ===
          "list" && tasks.data?.length === 0 ? (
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
          codes={codes}
        />
      ) : (
        <ul>
          {tasks.data?.map((task) => (
            <li
              key={task.id}
              className="flex items-center justify-between gap-3 border-b py-3"
            >
              <span>
                {taskCodeFor(codes, task, projectKey)} · {task.title}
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
