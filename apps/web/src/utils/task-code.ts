import type { UUID } from "@/api/types/common";

type CodeTask = {
  id: UUID;
  parent_task_id: UUID | null;
  task_number: number;
  created_at?: string;
};

function prefixFor(projectKey: string) {
  return (
    projectKey.match(/^[a-z]{1,3}\d*/i)?.[0] ?? projectKey.slice(0, 3)
  ).toUpperCase();
}

function sortSiblings(tasks: CodeTask[]) {
  return [...tasks].sort(
    (left, right) =>
      left.task_number - right.task_number ||
      (left.created_at ?? "").localeCompare(right.created_at ?? ""),
  );
}

export function buildTaskCodes(tasks: CodeTask[], projectKey: string) {
  const prefix = prefixFor(projectKey);
  const byId = new Map<UUID, CodeTask>(
    tasks.map((task) => [task.id, task]),
  );
  const children = new Map<UUID, CodeTask[]>();
  for (const task of tasks) {
    if (!task.parent_task_id || !byId.has(task.parent_task_id)) continue;
    const siblings = children.get(task.parent_task_id) ?? [];
    siblings.push(task);
    children.set(task.parent_task_id, siblings);
  }
  for (const [parentId, siblings] of children) {
    children.set(parentId, sortSiblings(siblings));
  }

  const codes = new Map<UUID, string>();

  function hasCycle(task: CodeTask) {
    const seen = new Set<UUID>([task.id]);
    let current = task.parent_task_id ? byId.get(task.parent_task_id) : null;
    while (current) {
      if (seen.has(current.id)) return true;
      seen.add(current.id);
      current = current.parent_task_id
        ? byId.get(current.parent_task_id)
        : null;
    }
    return false;
  }

  function codeFor(task: CodeTask, depth: number): string {
    const known = codes.get(task.id);
    if (known) return known;
    const parent = task.parent_task_id ? byId.get(task.parent_task_id) : null;
    if (!parent || depth > 8 || hasCycle(task)) {
      const fallback = `${prefix}-${task.task_number}`;
      codes.set(task.id, fallback);
      return fallback;
    }
    const parentCode = codeFor(parent, depth + 1);
    const siblings = children.get(parent.id) ?? [];
    const index = siblings.findIndex((sibling) => sibling.id === task.id);
    const code = `${parentCode}-${Math.max(index, 0) + 1}`;
    codes.set(task.id, code);
    return code;
  }

  for (const task of tasks) codeFor(task, 0);
  return codes;
}

export function taskCodeFor(
  codes: Map<UUID, string>,
  task: Pick<CodeTask, "id" | "task_number">,
  projectKey: string,
) {
  return (
    codes.get(task.id) ??
    `${prefixFor(projectKey)}-${task.task_number}`
  );
}
