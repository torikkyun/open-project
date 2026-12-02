import type { UUID } from "@/api/types/common";
import type { ProjectStatus } from "@/api/types/projects";
import type { Task } from "@/api/types/tasks";
import type { User } from "@/api/types/users";

/** Số việc đang mở mà một người nhận thêm được trước khi bị coi là quá tải. */
export const WORKLOAD_LIMIT = 10;

export type MemberWorkload = {
  open: number;
  completed: number;
  overloaded: boolean;
};

export function buildWorkload(
  tasks: Task[],
  statuses: ProjectStatus[],
): Map<UUID, MemberWorkload> {
  const closed = new Set(
    statuses
      .filter(
        (status) =>
          status.category === "completed" || status.category === "canceled",
      )
      .map((status) => status.id),
  );
  const workloads = new Map<UUID, MemberWorkload>();
  for (const task of tasks) {
    if (!task.assignee_id) continue;
    const current = workloads.get(task.assignee_id) ?? {
      open: 0,
      completed: 0,
      overloaded: false,
    };
    if (closed.has(task.status_id)) current.completed += 1;
    else current.open += 1;
    workloads.set(task.assignee_id, current);
  }
  for (const workload of workloads.values()) {
    workload.overloaded = workload.open > WORKLOAD_LIMIT;
  }
  return workloads;
}

export function overloadedCount(
  members: User[],
  workloads: Map<UUID, MemberWorkload> | null,
) {
  if (!workloads) return 0;
  return members.filter((member) => workloads.get(member.id)?.overloaded)
    .length;
}

export function normalizeText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase()
    .trim();
}

export function matchesMember(member: User, query: string) {
  const needle = normalizeText(query);
  if (!needle) return true;
  return (
    normalizeText(member.full_name).includes(needle) ||
    normalizeText(member.email).includes(needle)
  );
}

/** Chủ dự án đứng đầu, phần còn lại theo tên như thứ tự API trả về. */
export function sortMembers(members: User[], ownerId: UUID) {
  return [...members].sort((a, b) => {
    if (a.id === ownerId) return -1;
    if (b.id === ownerId) return 1;
    return a.full_name.localeCompare(b.full_name, "vi");
  });
}
