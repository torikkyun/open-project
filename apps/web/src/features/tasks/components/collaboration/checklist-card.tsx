import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";

import type { UUID } from "@/api/types/common";
import type { Checklist } from "@/api/types/tasks";
import { Alert, AlertDescription } from "@/components/ui/alert";import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDeleteChecklist, useUpdateChecklist } from "@/services/collaboration.service";
import { ChecklistAddItem } from "./checklist-add-item";
import { ChecklistItemRow } from "./checklist-item";

export function ChecklistCard({
  projectId,
  taskId,
  list,
  disabled,
}: {
  projectId: UUID;
  taskId: UUID;
  list: Checklist;
  disabled: boolean;
}) {
  const [editingTitle, setEditingTitle] = useState(false);
  const [title, setTitle] = useState(list.title);
  const updateList = useUpdateChecklist(projectId, taskId);
  const deleteList = useDeleteChecklist(projectId, taskId);
  const busy = disabled || updateList.isPending || deleteList.isPending;
  const done = list.items.filter((item) => item.done).length;
  const error = updateList.error ?? deleteList.error;

  return (
    <div className="flex flex-col gap-2 rounded-lg bg-muted/40 p-2.5">
      <div className="flex items-center gap-1">
        {editingTitle ? (
          <form
            className="flex min-w-0 flex-1 items-center gap-1"
            onSubmit={(event) => {
              event.preventDefault();
              const next = title.trim();
              if (next && next !== list.title) {
                updateList.mutate(
                  { id: list.id, title: next },
                  { onSuccess: () => setEditingTitle(false) },
                );
              } else {
                setEditingTitle(false);
                setTitle(list.title);
              }
            }}
          >
            <Input
              aria-label={`Tên checklist ${list.title}`}
              value={title}
              maxLength={200}
              className="h-7"
              onChange={(event) => setTitle(event.target.value)}
            />
            <Button
              type="submit"
              size="xs"
              disabled={busy || !title.trim()}
              aria-label="Lưu tên checklist"
            >
              Lưu
            </Button>
            <Button
              type="button"
              size="xs"
              variant="ghost"
              disabled={busy}
              aria-label="Hủy sửa tên checklist"
              onClick={() => {
                setEditingTitle(false);
                setTitle(list.title);
              }}
            >
              Hủy
            </Button>
          </form>
        ) : (
          <strong className="min-w-0 flex-1 truncate text-sm">
            {list.title}
          </strong>
        )}
        <span className="shrink-0 text-meta tabular-nums text-muted-foreground">
          {done}/{list.items.length}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={`Sửa tên checklist ${list.title}`}
          title="Sửa tên checklist"
          disabled={busy || editingTitle}
          onClick={() => {
            setEditingTitle(true);
            setTitle(list.title);
          }}
        >
          <Pencil aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={`Xóa checklist ${list.title}`}
          title="Xóa checklist"
          disabled={busy}
          onClick={() => {
            if (window.confirm(`Xóa checklist "${list.title}" và các mục?`)) {
              deleteList.mutate(list.id);
            }
          }}
        >
          <Trash2 aria-hidden="true" />
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-0.5">
        {list.items.map((item, index) => (
          <ChecklistItemRow
            key={item.id}
            projectId={projectId}
            taskId={taskId}
            listId={list.id}
            items={list.items}
            item={item}
            index={index}
            disabled={busy}
          />
        ))}
      </div>

      <ChecklistAddItem
        projectId={projectId}
        taskId={taskId}
        listId={list.id}
        listTitle={list.title}
        disabled={busy}
      />
    </div>
  );
}
