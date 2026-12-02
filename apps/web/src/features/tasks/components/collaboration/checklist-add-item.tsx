import { useState } from "react";

import type { UUID } from "@/api/types/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCreateChecklistItem } from "@/services/collaboration.service";

export function ChecklistAddItem({
  projectId,
  taskId,
  listId,
  listTitle,
  disabled,
}: {
  projectId: UUID;
  taskId: UUID;
  listId: UUID;
  listTitle: string;
  disabled: boolean;
}) {
  const [content, setContent] = useState("");
  const createItem = useCreateChecklistItem(projectId, taskId);

  return (
    <form
      className="flex flex-col gap-1"
      onSubmit={(event) => {
        event.preventDefault();
        const next = content.trim();
        if (!next) return;
        createItem.mutate(
          { checklistId: listId, content: next },
          { onSuccess: () => setContent("") },
        );
      }}
    >
      <div className="flex gap-1">
        <Input
          aria-label={`Mục mới trong ${listTitle}`}
          placeholder="Thêm mục..."
          maxLength={500}
          value={content}
          className="h-7"
          onChange={(event) => setContent(event.target.value)}
        />
        <Button
          type="submit"
          size="xs"
          variant="outline"
          disabled={disabled || createItem.isPending || !content.trim()}
        >
          Thêm mục
        </Button>
      </div>
      {createItem.error && (
        <p role="alert" className="text-meta text-destructive">
          {createItem.error.message}
        </p>
      )}
    </form>
  );
}
