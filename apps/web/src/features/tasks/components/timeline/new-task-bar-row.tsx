import type { CSSProperties } from "react";

import { TableCell, TableRow } from "@/components/ui/table";

export function NewTaskBarRow({
  timelineWidth,
  gridStyle,
}: {
  timelineWidth: number;
  gridStyle: CSSProperties;
}) {
  return (
    <TableRow className="h-task-row bg-muted/40">
      <TableCell
        className="relative px-0 py-2"
        style={{
          width: timelineWidth,
          backgroundImage: gridStyle.backgroundImage,
          backgroundSize: gridStyle.backgroundSize,
          backgroundPositionX: gridStyle.backgroundPositionX,
        }}
      >
        <div className="relative h-8" style={{ width: timelineWidth }} />
      </TableCell>
    </TableRow>
  );
}
