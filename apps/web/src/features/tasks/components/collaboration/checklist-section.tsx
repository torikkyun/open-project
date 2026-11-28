import { useState, type FormEvent } from "react";

import type { UUID } from "@/api/types/common";
import type { Task } from "@/api/types/tasks";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  useChecklists,
  useCreateChecklist,
  useCreateChecklistItem,
  useDeleteChecklist,
  useUpdateChecklist,
} from "@/services/collaboration.service";
import { ChecklistItemRow } from "./checklist-item";

export function ChecklistSection({
  projectId,
  task,
}: {
  projectId: UUID;
  task: Task;
}) {
  const [checklistTitle, setChecklistTitle] = useState("");
  const [itemText, setItemText] = useState<Record<string, string>>({});
  const [editingList, setEditingList] = useState<{
    listId: UUID;
    text: string;
  } | null>(null);
  const checklists = useChecklists(projectId, task.id);
  const createChecklist = useCreateChecklist(projectId, task.id);
  const updateChecklist = useUpdateChecklist(projectId, task.id);
  const deleteChecklist = useDeleteChecklist(projectId, task.id);
  const createChecklistItem = useCreateChecklistItem(projectId, task.id);
  const writes = [
    createChecklist,
    updateChecklist,
    deleteChecklist,
    createChecklistItem,
  ];
  const busy = writes.some((mutation) => mutation.isPending);
  const error =
    checklists.error ?? writes.map((mutation) => mutation.error).find(Boolean);

  function submitChecklist(event: FormEvent) {
    event.preventDefault();
    const title = checklistTitle.trim();
    if (!title) return;
    createChecklist.mutate(title, { onSuccess: () => setChecklistTitle("") });
  }

  return (
    <section className="flex flex-col gap-3">
      <h3 className="font-medium">Checklist</h3>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}
      {checklists.isPending && <p>Đang tải checklist...</p>}
      {checklists.data?.map((list) => (
        <div
          key={list.id}
          className="flex flex-col gap-3 rounded-lg bg-muted/40 p-3"
        >
          <div className="flex items-center justify-between gap-2">
            <strong className="text-sm">{list.title}</strong>
            <Button
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() =>
                setEditingList({ listId: list.id, text: list.title })
              }
            >
              Sửa tên
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => {
                if (window.confirm(`Xóa checklist "${list.title}" và các mục?`))
                  deleteChecklist.mutate(list.id);
              }}
            >
              Xóa checklist
            </Button>
          </div>
          {editingList?.listId === list.id && (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const title = editingList.text.trim();
                if (title && title !== list.title)
                  updateChecklist.mutate(
                    { id: list.id, title },
                    { onSuccess: () => setEditingList(null) },
                  );
              }}
            >
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor={`checklist-${list.id}`}>
                    Tên checklist
                  </FieldLabel>
                  <Input
                    id={`checklist-${list.id}`}
                    maxLength={200}
                    value={editingList.text}
                    onChange={(event) =>
                      setEditingList({
                        ...editingList,
                        text: event.target.value,
                      })
                    }
                  />
                </Field>
                <div className="flex gap-2">
                  <Button
                    type="submit"
                    disabled={
                      busy ||
                      !editingList.text.trim() ||
                      editingList.text.trim() === list.title
                    }
                  >
                    Lưu
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={() => setEditingList(null)}
                  >
                    Hủy
                  </Button>
                </div>
              </FieldGroup>
            </form>
          )}
          {list.items.map((item, index) => (
            <ChecklistItemRow
              key={item.id}
              projectId={projectId}
              taskId={task.id}
              listId={list.id}
              items={list.items}
              item={item}
              index={index}
              disabled={busy}
            />
          ))}
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              const content = (itemText[list.id] ?? "").trim();
              if (content)
                createChecklistItem.mutate(
                  { checklistId: list.id, content },
                  {
                    onSuccess: () =>
                      setItemText((current) => ({
                        ...current,
                        [list.id]: "",
                      })),
                  },
                );
            }}
          >
            <Input
              aria-label={`Mục mới trong ${list.title}`}
              maxLength={500}
              value={itemText[list.id] ?? ""}
              onChange={(event) =>
                setItemText((current) => ({
                  ...current,
                  [list.id]: event.target.value,
                }))
              }
            />
            <Button
              type="submit"
              disabled={busy || !(itemText[list.id] ?? "").trim()}
            >
              Thêm mục
            </Button>
          </form>
        </div>
      ))}
      <form onSubmit={submitChecklist} className="flex gap-2">
        <Input
          aria-label="Tên checklist mới"
          maxLength={200}
          value={checklistTitle}
          onChange={(event) => setChecklistTitle(event.target.value)}
        />
        <Button
          type="submit"
          variant="outline"
          disabled={busy || !checklistTitle.trim()}
        >
          Thêm checklist
        </Button>
      </form>
    </section>
  );
}
