import { useRef, useState } from "react";

import type { UUID } from "@/api/types/common";
import type { Task, TaskUpdate } from "@/api/types/tasks";
import { Textarea } from "@/components/ui/textarea";

// Ghi chú A8: Esc phải huỷ, không được lưu giá trị vừa gõ. Vì blur chạy
// đồng bộ ngay sau Esc, dùng ref để onBlur bỏ qua lần commit đó.
export function TaskDetailTitle({
  task,
  updateTask,
}: {
  task: Task;
  updateTask: (taskId: UUID, changes: TaskUpdate) => void;
}) {
  const [draft, setDraft] = useState(task.title);
  const canceledRef = useRef(false);

  return (
    <Textarea
      value={draft}
      rows={1}
      maxLength={200}
      spellCheck={false}
      autoComplete="off"
      aria-label={`Tiêu đề ${task.title}`}
      className="min-h-0 resize-none border-transparent bg-transparent px-1 py-1 font-heading text-xl leading-7 font-medium tracking-tightest hover:border-input focus-visible:border-ring md:text-xl"
      onChange={(event) => setDraft(event.target.value)}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === "Enter") {
          event.preventDefault();
          event.currentTarget.blur();
        }
        if (event.key === "Escape") {
          canceledRef.current = true;
          setDraft(task.title);
          event.currentTarget.blur();
        }
      }}
      onBlur={() => {
        if (canceledRef.current) {
          canceledRef.current = false;
          setDraft(task.title);
          return;
        }
        const next = draft.trim();
        if (!next || next === task.title) {
          setDraft(task.title);
          return;
        }
        updateTask(task.id, { title: next });
      }}
    />
  );
}
