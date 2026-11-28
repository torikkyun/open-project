import { useState } from "react";

import type { UUID } from "@/api/types/common";
import type { ChecklistItem } from "@/api/types/tasks";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  useDeleteChecklistItem,
  useUpdateChecklistItem,
} from "@/services/collaboration.service";
import { positionForMove } from "../../utils/checklist-order";

export function ChecklistItemRow({
  projectId,
  taskId,
  listId,
  items,
  item,
  index,
  disabled,
}: {
  projectId: UUID;
  taskId: UUID;
  listId: UUID;
  items: ChecklistItem[];
  item: ChecklistItem;
  index: number;
  disabled: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState("");
  const [positionError, setPositionError] = useState<string | null>(null);
  const updateMutation = useUpdateChecklistItem(projectId, taskId);
  const deleteMutation = useDeleteChecklistItem(projectId, taskId);
  const busy = disabled || updateMutation.isPending || deleteMutation.isPending;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <label className="flex flex-1 items-center gap-2 text-sm">
        <Checkbox
          checked={item.done}
          disabled={busy}
          onCheckedChange={(done) =>
            updateMutation.mutate({
              checklistId: listId,
              itemId: item.id,
              changes: { done },
            })
          }
        />
        {item.content}
      </label>
      <Button
        variant="ghost"
        size="sm"
        disabled={busy}
        aria-label={`Sửa ${item.content}`}
        onClick={() => {
          setEditing(true);
          setEditText(item.content);
        }}
      >
        Sửa
      </Button>
      {([-1, 1] as const).map((direction) => (
        <Button
          key={direction}
          variant="ghost"
          size="sm"
          disabled={
            busy ||
            (direction === -1 ? index === 0 : index === items.length - 1)
          }
          aria-label={`${direction === -1 ? "Chuyển lên" : "Chuyển xuống"} ${item.content}`}
          onClick={() => {
            const position = positionForMove(items, index, direction);
            if (position === null) {
              setPositionError(
                "Không thể sắp xếp mục vì vị trí bị trùng hoặc không đủ khoảng cách.",
              );
              return;
            }
            setPositionError(null);
            updateMutation.mutate({
              checklistId: listId,
              itemId: item.id,
              changes: { position },
            });
          }}
        >
          {direction === -1 ? "Lên" : "Xuống"}
        </Button>
      ))}
      {positionError && (
        <p role="alert" className="w-full text-sm text-destructive">
          {positionError}
        </p>
      )}
      {updateMutation.error && (
        <p role="alert" className="w-full text-sm text-destructive">
          {updateMutation.error.message}
        </p>
      )}
      <Button
        variant="ghost"
        size="sm"
        aria-label={`Xóa ${item.content}`}
        disabled={busy}
        onClick={() => {
          if (window.confirm(`Xóa mục "${item.content}"?`))
            deleteMutation.mutate({ checklistId: listId, itemId: item.id });
        }}
      >
        Xóa
      </Button>
      {editing && (
        <form
          className="w-full"
          onSubmit={(event) => {
            event.preventDefault();
            const content = editText.trim();
            if (content && content !== item.content)
              updateMutation.mutate(
                {
                  checklistId: listId,
                  itemId: item.id,
                  changes: { content },
                },
                { onSuccess: () => setEditing(false) },
              );
          }}
        >
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor={`checklist-item-${item.id}`}>
                Nội dung mục
              </FieldLabel>
              <Input
                id={`checklist-item-${item.id}`}
                maxLength={500}
                value={editText}
                onChange={(event) => setEditText(event.target.value)}
              />
            </Field>
            <div className="flex gap-2">
              <Button
                type="submit"
                disabled={
                  busy || !editText.trim() || editText.trim() === item.content
                }
              >
                Lưu
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => setEditing(false)}
              >
                Hủy
              </Button>
            </div>
          </FieldGroup>
        </form>
      )}
    </div>
  );
}
