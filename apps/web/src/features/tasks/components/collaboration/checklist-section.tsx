import { useState, type FormEvent } from "react";

import type { UUID } from "@/api/types/common";
import type { Task } from "@/api/types/tasks";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  useChecklists,
  useCreateChecklist,
} from "@/services/collaboration.service";
import { ChecklistCard } from "./checklist-card";

export function ChecklistSection({
  projectId,
  task,
}: {
  projectId: UUID;
  task: Task;
}) {
  const [checklistTitle, setChecklistTitle] = useState("");
  const checklists = useChecklists(projectId, task.id);
  const createChecklist = useCreateChecklist(projectId, task.id);
  const error = checklists.error ?? createChecklist.error;
  const lists = checklists.data ?? [];
  const total = lists.reduce((count, list) => count + list.items.length, 0);
  const done = lists.reduce(
    (count, list) => count + list.items.filter((item) => item.done).length,
    0,
  );

  function submitChecklist(event: FormEvent) {
    event.preventDefault();
    const title = checklistTitle.trim();
    if (!title) return;
    createChecklist.mutate(title, { onSuccess: () => setChecklistTitle("") });
  }

  return (
    <section className="flex flex-col gap-2.5" aria-label="Danh sách kiểm tra">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-medium">Danh sách kiểm tra</h3>
        {total > 0 && (
          <span className="text-meta tabular-nums text-muted-foreground">
            {done}/{total} mục
          </span>
        )}
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}

      {checklists.isPending ? (
        <p className="text-sm text-muted-foreground">Đang tải checklist...</p>
      ) : lists.length ? (
        <div className="flex flex-col gap-2">
          {lists.map((list) => (
            <ChecklistCard
              key={list.id}
              projectId={projectId}
              taskId={task.id}
              list={list}
              disabled={createChecklist.isPending}
            />
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Chưa có checklist.</p>
      )}

      <form className="flex gap-1" onSubmit={submitChecklist}>
        <Input
          aria-label="Tên checklist mới"
          placeholder="Tên checklist mới"
          maxLength={200}
          value={checklistTitle}
          className="h-7"
          onChange={(event) => setChecklistTitle(event.target.value)}
        />
        <Button
          type="submit"
          size="xs"
          variant="outline"
          disabled={createChecklist.isPending || !checklistTitle.trim()}
        >
          Thêm checklist
        </Button>
      </form>
    </section>
  );
}
