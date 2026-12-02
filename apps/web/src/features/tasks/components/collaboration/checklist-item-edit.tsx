import { useState } from "react";

import type { ChecklistItem } from "@/api/types/tasks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function ChecklistItemEditForm({
  item,
  busy,
  onSave,
  onCancel,
}: {
  item: ChecklistItem;
  busy: boolean;
  onSave: (content: string) => void;
  onCancel: () => void;
}) {
  const [text, setText] = useState(item.content);

  return (
    <form
      className="flex flex-col gap-1 pl-6"
      onSubmit={(event) => {
        event.preventDefault();
        const content = text.trim();
        if (!content || content === item.content) {
          onCancel();
          return;
        }
        onSave(content);
      }}
    >
      <div className="flex gap-1">
        <Input
          aria-label={`Nội dung mục ${item.content}`}
          value={text}
          maxLength={500}
          className="h-7"
          onChange={(event) => setText(event.target.value)}
        />
        <Button type="submit" size="xs" disabled={busy || !text.trim()}>
          Lưu
        </Button>
        <Button
          type="button"
          size="xs"
          variant="ghost"
          disabled={busy}
          onClick={onCancel}
        >
          Hủy
        </Button>
      </div>
    </form>
  );
}
