import { useState } from "react";
import { ChevronDown, ChevronUp, Pencil, Trash2 } from "lucide-react";

import type { UUID } from "@/api/types/common";
import type { ChecklistItem } from "@/api/types/tasks";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useDeleteChecklistItem, useUpdateChecklistItem } from "@/services/collaboration.service";
import { positionForMove } from "../../utils/checklist-order";
import { ChecklistItemEditForm } from "./checklist-item-edit";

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
  const [positionError, setPositionError] = useState<string | null>(null);
  const updateMutation = useUpdateChecklistItem(projectId, taskId);
  const deleteMutation = useDeleteChecklistItem(projectId, taskId);
  const busy = disabled || updateMutation.isPending || deleteMutation.isPending;
  const error = positionError ?? updateMutation.error?.message ?? null;

  return (
    <div className="group/check flex flex-col gap-1 rounded-md px-1 py-1 transition-colors hover:bg-muted/60">
      <div className="flex min-w-0 items-center gap-2">
        <Checkbox
          id={`check-item-${item.id}`}
          checked={item.done}
          disabled={busy}
          aria-label={item.content}
          onCheckedChange={(done) =>
            updateMutation.mutate({
              checklistId: listId,
              itemId: item.id,
              changes: { done },
            })
          }
        />
        <label
          htmlFor={`check-item-${item.id}`}
          className={`min-w-0 flex-1 cursor-pointer truncate text-compact ${
            item.done ? "text-muted-foreground line-through" : "text-foreground"
          }`}
        >
          {item.content}
        </label>
        <div className="flex shrink-0 items-center">
          {([-1, 1] as const).map((direction) => (
            <Button
              key={direction}
              type="button"
              variant="ghost"
              size="icon-xs"
              disabled={
                busy ||
                (direction === -1 ? index === 0 : index === items.length - 1)
              }
              aria-label={`${direction === -1 ? "Chuyển lên" : "Chuyển xuống"} ${item.content}`}
              title={direction === -1 ? "Chuyển lên" : "Chuyển xuống"}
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
              {direction === -1 ? (
                <ChevronUp aria-hidden="true" />
              ) : (
                <ChevronDown aria-hidden="true" />
              )}
            </Button>
          ))}
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            disabled={busy}
            aria-label={`Sửa ${item.content}`}
            title="Sửa mục"
            onClick={() => {
              setEditing((current) => !current);
            }}
          >
            <Pencil aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            disabled={busy}
            aria-label={`Xóa ${item.content}`}
            title="Xóa mục"
            onClick={() => {
              if (window.confirm(`Xóa mục "${item.content}"?`)) {
                deleteMutation.mutate({ checklistId: listId, itemId: item.id });
              }
            }}
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      </div>

      {editing && (
        <ChecklistItemEditForm
          item={item}
          busy={busy}
          onCancel={() => setEditing(false)}
          onSave={(content) =>
            updateMutation.mutate(
              { checklistId: listId, itemId: item.id, changes: { content } },
              { onSuccess: () => setEditing(false) },
            )
          }
        />
      )}

      {error && (
        <p role="alert" className="pl-6 text-meta text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
