import { useState } from "react";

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
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import {
  useCollaborationTasks,
  useCreateTaskLink,
  useDeleteTaskLink,
  useTaskLinks,
} from "@/services/collaboration.service";

export function TaskLinks({
  projectId,
  task,
}: {
  projectId: UUID;
  task: Task;
}) {
  const [target, setTarget] = useState("");
  const [kind, setKind] = useState<LinkKind>("relates");
  const links = useTaskLinks(projectId, task.id);
  const tasks = useCollaborationTasks(projectId);
  const createLink = useCreateTaskLink(projectId, task.id);
  const deleteLink = useDeleteTaskLink(projectId, task.id);
  const busy = createLink.isPending || deleteLink.isPending;
  const error = links.error ?? tasks.error ?? createLink.error ?? deleteLink.error;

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
            : {link.task.task_number} · {link.task.title}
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
            <FieldLabel htmlFor="link-target">Công việc liên kết</FieldLabel>
            <NativeSelect
              id="link-target"
              value={target}
              onChange={(event) => setTarget(event.target.value)}
            >
              <NativeSelectOption value="">Chọn công việc</NativeSelectOption>
              {tasks.data
                ?.filter((item) => item.id !== task.id)
                .map((item) => (
                  <NativeSelectOption key={item.id} value={item.id}>
                    {item.task_number} · {item.title}
                  </NativeSelectOption>
                ))}
            </NativeSelect>
          </Field>
          <Field>
            <FieldLabel htmlFor="link-kind">Loại liên kết</FieldLabel>
            <NativeSelect
              id="link-kind"
              value={kind}
              onChange={(event) => setKind(event.target.value as LinkKind)}
            >
              <NativeSelectOption value="relates">Liên quan</NativeSelectOption>
              <NativeSelectOption value="blocks">Chặn</NativeSelectOption>
              <NativeSelectOption value="duplicates">
                Trùng lặp
              </NativeSelectOption>
            </NativeSelect>
          </Field>
          <Button
            type="submit"
            variant="outline"
            disabled={!target || busy}
          >
            Thêm liên kết
          </Button>
        </FieldGroup>
      </form>
    </section>
  );
}
