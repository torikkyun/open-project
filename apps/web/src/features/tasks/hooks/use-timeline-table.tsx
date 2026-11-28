import { useMemo, type Dispatch, type RefObject, type SetStateAction } from "react";
import { useTable } from "@tanstack/react-table";

import type { Task } from "@/api/types/tasks";
import { taskFeatures } from "../components/task-table-features";
import type { TaskListContext } from "../components/task-list-types";
import { createTimelineColumns } from "../components/timeline/timeline-columns";

export function useTimelineTable({
  ctxRef,
  visibleTasks,
  rowSelection,
  setRowSelection,
}: {
  ctxRef: RefObject<TaskListContext>;
  visibleTasks: Task[];
  rowSelection: Record<string, true>;
  setRowSelection: Dispatch<SetStateAction<Record<string, true>>>;
}) {
  const columns = useMemo(() => createTimelineColumns(ctxRef), [ctxRef]);
  const table = useTable({
    features: taskFeatures,
    data: visibleTasks,
    columns,
    getRowId: (task) => task.id,
    state: { rowSelection },
    onRowSelectionChange: setRowSelection,
  });
  const tableOrderKey = visibleTasks.map((task) => task.id).join(",");
  const headerRows = table.getHeaderGroups().map((group) => ({
    id: group.id,
    cells: group.headers.map((header) => ({
      id: header.id,
      content: header.isPlaceholder ? null : (
        <table.FlexRender header={header} />
      ),
    })),
  }));
  return { columns, table, tableOrderKey, headerRows };
}

export type TimelineTableState = ReturnType<typeof useTimelineTable>;
