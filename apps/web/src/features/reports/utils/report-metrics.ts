import type { ProjectStatus } from "@/api/types/projects";
import type { Task } from "@/api/types/tasks";

export type MemberLike = { id: string; full_name: string };

const DAY_MS = 86_400_000;

export function utcToday(now = new Date()): Date {
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
}

export function parseDay(value: string | null): Date | null {
  if (!value) return null;
  const day = new Date(`${value.slice(0, 10)}T00:00:00.000Z`);
  return Number.isNaN(day.getTime()) ? null : day;
}

export function startOfWeek(date: Date): Date {
  const day = new Date(date);
  day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
  return day;
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

function statusOf(statuses: ProjectStatus[], statusId: string) {
  return statuses.find((status) => status.id === statusId);
}

export function isOpenTask(task: Task, statuses: ProjectStatus[]): boolean {
  const category = statusOf(statuses, task.status_id)?.category;
  return category !== "completed" && category !== "canceled";
}

export function statusDistribution(tasks: Task[], statuses: ProjectStatus[]) {
  return statuses
    .map((status) => ({
      id: status.id,
      name: status.name,
      color: status.color,
      category: status.category,
      count: tasks.filter((task) => task.status_id === status.id).length,
    }))
    .filter((row) => row.count > 0)
    .sort((a, b) => b.count - a.count);
}

export function workload(
  tasks: Task[],
  statuses: ProjectStatus[],
  members: MemberLike[],
) {
  const open = tasks.filter((task) => isOpenTask(task, statuses));
  const rows = members.map((member) => ({
    id: member.id,
    name: member.full_name,
    open: open.filter((task) => task.assignee_id === member.id).length,
  }));
  const unassigned = open.filter((task) => !task.assignee_id).length;
  if (unassigned > 0) {
    rows.push({ id: "unassigned", name: "Chưa phân công", open: unassigned });
  }
  return rows
    .filter((row) => row.open > 0)
    .sort((a, b) => b.open - a.open);
}

export function createdPerWeek(tasks: Task[], now = new Date(), weeks = 8) {
  const today = utcToday(now);
  const firstWeek = addDays(startOfWeek(today), -(weeks - 1) * 7);
  const buckets = Array.from({ length: weeks }, (_, index) => {
    const start = addDays(firstWeek, index * 7);
    return {
      key: start.toISOString().slice(0, 10),
      label: start.toLocaleDateString("vi-VN", {
        day: "numeric",
        month: "numeric",
        timeZone: "UTC",
      }),
      count: 0,
    };
  });
  for (const task of tasks) {
    const created = parseDay(task.created_at);
    if (!created) continue;
    const index = Math.floor(
      (created.getTime() - firstWeek.getTime()) / (7 * DAY_MS),
    );
    if (index >= 0 && index < weeks) buckets[index].count += 1;
  }
  return buckets;
}

export function overdueTasks(
  tasks: Task[],
  statuses: ProjectStatus[],
  now = new Date(),
) {
  const today = utcToday(now);
  return tasks
    .filter((task) => {
      if (!isOpenTask(task, statuses)) return false;
      const due = parseDay(task.due_at);
      return due !== null && due < today;
    })
    .sort((a, b) => (a.due_at ?? "").localeCompare(b.due_at ?? ""));
}

export function summary(
  tasks: Task[],
  statuses: ProjectStatus[],
  now = new Date(),
) {
  const today = utcToday(now);
  return {
    total: tasks.length,
    doing: tasks.filter(
      (task) => statusOf(statuses, task.status_id)?.category === "started",
    ).length,
    done: tasks.filter(
      (task) => statusOf(statuses, task.status_id)?.category === "completed",
    ).length,
    overdue: overdueTasks(tasks, statuses, today).length,
  };
}

export function daysOverdue(dueAt: string | null, now = new Date()): number {
  const due = parseDay(dueAt);
  if (!due) return 0;
  return Math.max(
    0,
    Math.round((utcToday(now).getTime() - due.getTime()) / DAY_MS),
  );
}
