import type { Task } from "@/api/types/tasks";

export function moveTask<T>(
  items: T[],
  sourceIndex: number,
  targetIndex: number,
) {
  const next = [...items];
  const [moved] = next.splice(sourceIndex, 1);
  if (moved !== undefined) next.splice(targetIndex, 0, moved);
  return next;
}

export function moveSelectedTasks<T extends { id: string }>(
  siblings: T[], selected: Set<string>, sourceIndex: number, targetIndex: number,
) {
  const moved = moveTask(siblings, sourceIndex, targetIndex);
  const sourceId = siblings[sourceIndex]?.id;
  const insertAt = moved.slice(0, moved.findIndex((task) => task.id === sourceId))
    .filter((task) => !selected.has(task.id)).length;
  const remaining = siblings.filter((task) => !selected.has(task.id));
  remaining.splice(insertAt, 0, ...siblings.filter((task) => selected.has(task.id)));
  return remaining;
}

export function boardSiblingOrder(tasks: Task[], source: Task, target: Task) {
  if (source.parent_task_id !== target.parent_task_id) return null;
  const siblings = tasks
    .filter((task) => task.parent_task_id === source.parent_task_id)
    .sort((left, right) => left.position - right.position);
  const from = siblings.findIndex((task) => task.id === source.id);
  const to = siblings.findIndex((task) => task.id === target.id);
  if (from < 0 || to < 0) return null;
  return moveTask(siblings, from, to).map((task) => task.id);
}
