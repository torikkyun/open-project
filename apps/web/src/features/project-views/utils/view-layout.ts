import type { ProjectStatus } from "@/api/types/projects";
import type { Task } from "@/api/types/tasks";

export function localDate(value: string | Date) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function groupByStatus(tasks: Task[], statuses: ProjectStatus[]) {
  const known = new Set(statuses.map((status) => status.id));
  const groups = statuses.map((status) => ({
    id: status.id,
    name: status.name,
    tasks: tasks.filter((task) => task.status_id === status.id),
  }));
  const other = tasks.filter((task) => !known.has(task.status_id));
  return other.length
    ? [...groups, { id: "", name: "Trạng thái khác", tasks: other }]
    : groups;
}

export function timelineRange(
  task: Pick<Task, "start_at" | "due_at">,
  month: string,
) {
  if (hasReversedDates(task)) return null;
  const start = task.start_at ? localDate(task.start_at) : null;
  const due = task.due_at ? localDate(task.due_at) : null;
  const first = start ?? due;
  const last = due ?? start;
  if (!first || !last) return null;
  const [year, monthNumber] = month.split("-").map(Number);
  const days = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const monthStart = `${month}-01`;
  const monthEnd = `${month}-${days}`;
  if (last < monthStart || first > monthEnd) return null;
  const firstDay = first < monthStart ? 1 : Number(first.slice(-2));
  const lastDay = last > monthEnd ? days : Number(last.slice(-2));
  return {
    left: ((firstDay - 1) / days) * 100,
    width: ((lastDay - firstDay + 1) / days) * 100,
  };
}

export function hasReversedDates(task: Pick<Task, "start_at" | "due_at">) {
  return (
    !!task.start_at &&
    !!task.due_at &&
    new Date(task.start_at).getTime() > new Date(task.due_at).getTime()
  );
}

export function shiftMonth(month: string, delta: number) {
  const [year, number] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, number - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}
