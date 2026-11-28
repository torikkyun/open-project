import type { ProjectStatus } from "@/api/types/projects";
import type { Task } from "@/api/types/tasks";

export function focusSummary(
  tasks: Task[],
  statuses: ProjectStatus[],
  now: number,
) {
  const categories = new Map(
    statuses.map((status) => [status.id, status.category]),
  );
  const weekEnd = now + 7 * 24 * 60 * 60 * 1000;
  let started = 0;
  let dueSoon = 0;

  for (const task of tasks) {
    const category = categories.get(task.status_id);
    if (task.archived_at || category === "completed" || category === "canceled")
      continue;
    if (category === "started") started++;
    const due = task.due_at ? Date.parse(task.due_at) : NaN;
    if (due >= now && due <= weekEnd) dueSoon++;
  }

  return { started, dueSoon };
}
