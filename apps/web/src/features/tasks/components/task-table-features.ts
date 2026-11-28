import {
  createColumnHelper,
  rowSelectionFeature,
  tableFeatures,
} from "@tanstack/react-table";

import type { Task } from "@/api/types/tasks";

export const taskFeatures = tableFeatures({ rowSelectionFeature });
export const columnHelper = createColumnHelper<typeof taskFeatures, Task>();
