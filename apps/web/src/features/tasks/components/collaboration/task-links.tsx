import { useMemo, useState } from "react";

import type { UUID } from "@/api/types/common";
import type { LinkKind, Task } from "@/api/types/tasks";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import {
  SelectField,
  type SelectOption,
} from "@/components/common/select-field";
import {
  useCollaborationTasks,
  useCreateTaskLink,
  useDeleteTaskLink,
  useTaskLinks,
} from "@/services/collaboration.service";
import { buildTaskCodes, taskCodeFor } from "@/utils/task-code";

export function TaskLinks({
  projectId,
  projectKey,
  task,
}: {
  projectId: UUID;
  projectKey: string;
  task: Task;
}) {
  const [target, setTarget] = useState("");
  const [kind, setKind] = useState<LinkKind>("relates");
  const links = useTaskLinks(projectId, task.id);
  const tasks = useCollaborationTasks(projectId);
  const createLink = useCreateTaskLink(projectId, task.id);
  const deleteLink = useDeleteTaskLink(projectId, task.id);
  const codes = useMemo(
    () => buildTaskCodes(tasks.data ?? [], projectKey),
    [tasks.data, projectKey],
  );
  const busy = createLink.isPending || deleteLink.isPending;
  const error = links.error ?? tasks.error ?? createLink.error ?? deleteLink.error;
  const targetOptions: SelectOption[] = (tasks.data ?? [])
    .filter((item) => item.id !== task.id)
    .map((item) => ({
      value: item.id,
      label: `${taskCodeFor(codes, item, projectKey)} · ${item.title}`,
    }));
  const kindOptions: SelectOption[] = [
    { value: "relates", label: "Liên quan" },
    { value: "blocks", label: "Chặn" },
    { value: "duplicates", label: "Trùng lặp" },
  ];

  return (
    <section className="flex flex-col gap-3">
      <h3 className="font-medium">Liên kết công việc</h3>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}
      {links.isPending && <p>Đang tải liên kết...</p>}
      {links.data?.map((link) => (
        <div key={link.id} className="flex items-center gap-2 text-sm">
          <span className="flex-1">
            {link.kind === "blocks"
              ? link.direction === "outgoing"
                ? "Chặn"
                : "Bị chặn bởi"
              : link.kind === "relates"
                ? "Liên quan"
                : "Trùng lặp"}
            : {taskCodeFor(codes, link.task, projectKey)} · {link.task.title}
          </span>
          <Button
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={() => {
              if (window.confirm(`Xóa liên kết với "${link.task.title}"?`))
                deleteLink.mutate(link.id);
            }}
          >
            Xóa
          </Button>
        </div>
      ))}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (target)
            createLink.mutate(
              { targetTaskId: target, kind },
              { onSuccess: () => setTarget("") },
            );
        }}
      >
        <FieldGroup>
          <Field>
            <FieldLabel>Công việc liên kết</FieldLabel>
            <SelectField
              options={targetOptions}
              value={target || null}
              onValueChange={(next) => setTarget(next ?? "")}
              label="Công việc liên kết"
              placeholder="Chọn công việc"
              searchable
              searchLabel="Tìm công việc theo mã hoặc tên"
              className="w-full sm:max-w-80"
            />
          </Field>
          <Field>
            <FieldLabel>Loại liên kết</FieldLabel>
            <SelectField
              options={kindOptions}
              value={kind}
              onValueChange={(next) => {
                if (next) setKind(next as LinkKind);
              }}
              label="Loại liên kết"
              className="w-full sm:max-w-56"
            />
          </Field>
          <Button
            type="submit"
            variant="outline"
            className="self-start"
            disabled={!target || busy}
          >
            Thêm liên kết
          </Button>
        </FieldGroup>
      </form>
    </section>
  );
}
