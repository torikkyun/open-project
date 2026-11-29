import { type ReactNode } from "react";
import { useSortable } from "@dnd-kit/react/sortable";
import type { Task } from "@/api/types/tasks";
import type { UUID } from "@/api/types/common";
import { TableRow } from "@/components/ui/table";

export function SortableTimelineRow({
  task,
  index,
  disabled,
  draggedGroup,
  hiddenChild,
  children,
}: {
  task: Task;
  index: number;
  disabled: boolean;
  draggedGroup: boolean;
  hiddenChild: boolean;
  children: (handleRef: (element: Element | null) => void) => ReactNode;
}) {
  const { ref, handleRef, isDragging } = useSortable<{
    parentTaskId: UUID | null;
  }>({
    id: task.id,
    index,
    group: task.parent_task_id ?? "root",
    data: { parentTaskId: task.parent_task_id },
    accept: (source) => source.data.parentTaskId === task.parent_task_id,
    disabled,
  });

  // Hai bảng dùng chung một scroller nên chiều cao hàng phải khớp TimelineTrack
  // (hàng 49px, header 41px); lệch 1px mỗi hàng sẽ dồn thành lệch cả cột.
  return (
    <TableRow
      ref={ref}
      className="group/task-row h-task-row data-[dragged-group=true]:invisible data-[hidden-child=true]:hidden"
      data-dragging={isDragging}
      data-dragged-group={draggedGroup}
      data-hidden-child={hiddenChild}
    >
      {children(handleRef)}
    </TableRow>
  );
}
