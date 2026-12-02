import type { Task } from "@/api/types/tasks";
import type { UUID } from "@/api/types/common";

export function groupTasks(tasks: Task[]) {
  const compare = (left: Task, right: Task) => left.position - right.position;
  const byId = new Map<UUID, Task>(
    tasks.map((task): [UUID, Task] => [task.id, task]),
  );
  const roots = tasks
    .filter((task) => task.parent_task_id === null)
    .sort(compare);
  const children = new Map<UUID, Task[]>();
  for (const task of tasks) {
    if (!task.parent_task_id) continue;
    const siblings = children.get(task.parent_task_id) ?? [];
    siblings.push(task);
    children.set(task.parent_task_id, siblings);
  }
  for (const siblings of children.values()) siblings.sort(compare);

  // Con của cha đã lưu trữ (cha không còn trong danh sách) vẫn phải hiện ở
  // Danh sách/Dòng thời gian. Coi chúng như hàng đầu cấp, nối sau cây root để
  // không chen vào giữa các công việc còn cha.
  const orphans = tasks
    .filter(
      (task) =>
        task.parent_task_id !== null && !byId.has(task.parent_task_id),
    )
    .sort(compare);
  const topLevels = [...roots, ...orphans];

  const ordered: Task[] = [];
  const included = new Set<UUID>();
  for (const root of roots) {
    ordered.push(root);
    included.add(root.id);
    for (const child of children.get(root.id) ?? []) {
      ordered.push(child);
      included.add(child.id);
    }
  }
  ordered.push(...tasks.filter((task) => !included.has(task.id)).sort(compare));

  return { roots, children, ordered, byId, topLevels, orphans };
}

export type TaskGroups = ReturnType<typeof groupTasks>;
