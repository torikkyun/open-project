import { useRef, useState } from "react";

import type { UUID } from "@/api/types/common";
import type { Task, TaskUpdate } from "@/api/types/tasks";
import { Textarea } from "@/components/ui/textarea";

export function TaskDescription({
  task,
  updateTask,
}: {
  task: Task;
  updateTask: (taskId: UUID, changes: TaskUpdate) => void;
}) {
  const [draft, setDraft] = useState(task.description ?? "");
  const canceledRef = useRef(false);

  return (
    <Textarea
      id="task-detail-description"
      value={draft}
      maxLength={10_000}
      spellCheck={false}
      aria-label={`Mô tả ${task.title}`}
      placeholder="Thêm mô tả cho công việc"
      className="min-h-24 resize-none border-transparent bg-transparent px-0 py-0 text-sm leading-6 hover:border-input focus-visible:border-ring md:text-sm"
      onChange={(event) => setDraft(event.target.value)}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || event.nativeEvent.isComposing) return;
        canceledRef.current = true;
        setDraft(task.description ?? "");
        event.currentTarget.blur();
      }}
      onBlur={() => {
        if (canceledRef.current) {
          canceledRef.current = false;
          setDraft(task.description ?? "");
          return;
        }
        const next = draft.trim();
        if (next === (task.description ?? "")) return;
        updateTask(task.id, { description: next || null });
      }}
    />
  );
}
