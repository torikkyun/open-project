import type { Task } from "@/api/types/tasks";
import type { UUID } from "@/api/types/common";
import type { TaskGroups } from "./task";

type CollapsedTasks = Record<UUID, true>;

export function matchesTaskSearch(
  task: Pick<Task, "title" | "description">,
  search: string,
) {
  const normalize = (value: string) =>
    value.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/gi, "d").toLocaleLowerCase().trim();
  const query = normalize(search);
  return !query || normalize(task.title).includes(query) ||
    normalize(task.description ?? "").includes(query);
}

// Cha hiệu lực để hiển thị/chèn công việc: cha đã lưu trữ (không còn trong danh
// sách) được coi như không có cha.
export function effectiveParentId(
  task: Pick<Task, "parent_task_id">,
  byId: Map<UUID, Task>,
) {
  return task.parent_task_id && byId.has(task.parent_task_id)
    ? task.parent_task_id
    : null;
}

export function isOrphanTask(
  task: Pick<Task, "parent_task_id">,
  byId: Map<UUID, Task>,
) {
  return task.parent_task_id !== null && !byId.has(task.parent_task_id);
}

// Nguồn duy nhất cho việc "hàng nào bị ẩn khi đang kéo": bảng trái và vùng bar
// phải dùng cùng một id cha, nếu không số hàng hai bên lệch nhau.
export function hiddenChildIdFor(activeTask: Task | null) {
  return activeTask && activeTask.parent_task_id === null
    ? activeTask.id
    : null;
}

export function isHiddenChild(task: Task, hiddenChildId: UUID | null) {
  return hiddenChildId !== null && task.parent_task_id === hiddenChildId;
}

export function displayedRowsFor(rows: Task[], hiddenChildId: UUID | null) {
  return hiddenChildId === null
    ? rows
    : rows.filter((task) => task.parent_task_id !== hiddenChildId);
}

export function collapsibleTaskIds(groups: TaskGroups) {
  return groups.topLevels
    .filter((task) => groups.children.has(task.id))
    .map((task) => task.id);
}

// Dựng danh sách hàng hiển thị từ cây công việc (gồm cả hàng mồ côi ở đầu cấp).
export function visibleTaskRows(
  groups: TaskGroups,
  matches: (task: Task) => boolean,
  collapsed: CollapsedTasks,
) {
  const result: Task[] = [];
  for (const top of groups.topLevels) {
    const children = (groups.children.get(top.id) ?? []).filter(matches);
    if (matches(top) || children.length) result.push(top);
    if ((matches(top) || children.length) && !collapsed[top.id]) {
      result.push(...children);
    }
  }
  return result;
}

export function draftPositionFor(
  task: Task,
  nextTask: Task | undefined,
  byId: Map<UUID, Task>,
): { parentTaskId: UUID | null; insertBeforeTaskId?: UUID } {
  const parentTaskId = effectiveParentId(task, byId);
  // Anchor hiển thị cho ô nháp: khi hàng kế tiếp là root nhưng hàng đang bấm là
  // con cuối, ô nháp vẫn phải nằm ngay dưới hàng đang bấm. useCreateTask chỉ
  // reorder trong danh sách cùng parent_task_id nên anchor khác cấp bị bỏ qua;
  // công việc mới nhận position cuối, tức ngay sau hàng vừa bấm.
  const insertBeforeTaskId =
    nextTask &&
    (nextTask.parent_task_id === parentTaskId ||
      (parentTaskId !== null && nextTask.parent_task_id === null))
      ? nextTask.id
      : undefined;
  return { parentTaskId, insertBeforeTaskId };
}
