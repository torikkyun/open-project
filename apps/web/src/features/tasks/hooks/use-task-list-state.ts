import { useMemo, useRef, useState, type FormEvent } from "react";

import type { UUID } from "@/api/types/common";
import type { Task } from "@/api/types/tasks";
import { groupTasks } from "../utils/task";
import { projectKeyPrefix } from "@/utils/project-key";
import { useDeferredSearch } from "@/hooks/use-deferred-search";
import { moveTask } from "../utils/task-list";
import { useProjectTasks } from "./use-project-tasks";
import type { TaskListContext } from "../components/task-list-types";
import { buildTaskCodes } from "@/utils/task-code";

export function useTaskListState(projectId: UUID, projectKey: string) {
  const [search, setSearch] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [rowSelection, setRowSelection] = useState<Record<string, true>>({});
  const [collapsedTasks, setCollapsedTasks] = useState<Record<UUID, true>>({});
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [detailTaskId, setDetailTaskId] = useState<UUID | null>(null);
  const [dragRevision, setDragRevision] = useState(0);

  const tasks = useProjectTasks(projectId);
  const taskGroups = useMemo(() => groupTasks(tasks.tasks), [tasks.tasks]);
  const taskCodes = useMemo(
    () => buildTaskCodes(tasks.tasks, projectKey),
    [tasks.tasks, projectKey],
  );
  const shortProjectKey = projectKeyPrefix(projectKey);
  const parentTaskIds = taskGroups.roots
    .filter((task) => taskGroups.children.has(task.id))
    .map((task) => task.id);
  const allTasksCollapsed =
    parentTaskIds.length > 0 &&
    parentTaskIds.every((taskId) => collapsedTasks[taskId]);
  const normalizedSearch = useDeferredSearch(search);
  const visibleTasks = useMemo(() => {
    const matches = (task: Task) =>
      (!normalizedSearch ||
        task.title.toLocaleLowerCase().includes(normalizedSearch)) &&
      (statusFilter === "all" || task.status_id === statusFilter) &&
      (assigneeFilter === "all" ||
        (assigneeFilter === "unassigned"
          ? task.assignee_id === null
          : task.assignee_id === assigneeFilter));
    const result: Task[] = [];
    for (const root of taskGroups.roots) {
      const matchingChildren = (taskGroups.children.get(root.id) ?? []).filter(
        matches,
      );
      if (matches(root) || matchingChildren.length) result.push(root);
      if (
        (matches(root) || matchingChildren.length) &&
        !collapsedTasks[root.id]
      ) {
        result.push(...matchingChildren);
      }
    }
    return result;
  }, [
    taskGroups,
    normalizedSearch,
    statusFilter,
    assigneeFilter,
    collapsedTasks,
  ]);
  const canReorder =
    !normalizedSearch && statusFilter === "all" && assigneeFilter === "all";

  function toggleAllTasks() {
    if (allTasksCollapsed) {
      setCollapsedTasks({});
      return;
    }
    const collapsed: Record<UUID, true> = {};
    for (const taskId of parentTaskIds) collapsed[taskId] = true;
    setCollapsedTasks(collapsed);
  }

  function startTaskBetween(task: Task, nextTask?: Task) {
    const parentTaskId =
      nextTask?.parent_task_id === task.id
        ? task.id
        : nextTask?.parent_task_id === task.parent_task_id
          ? task.parent_task_id
          : null;
    tasks.setNewTask({
      parentTaskId,
      ...(nextTask &&
      (nextTask.parent_task_id === parentTaskId ||
        nextTask.parent_task_id === task.id)
        ? { insertBeforeTaskId: nextTask.id }
        : {}),
      title: "",
      assigneeId: "",
      reporterId: "",
      priority: "none",
      startAt: "",
      dueAt: "",
    });
  }

  function submitNewTask(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (!tasks.newTask?.title.trim() || tasks.createPending) return;
    tasks.submitNewTask(tasks.newTask);
  }

  function submitQuickTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    tasks.submitQuickTask(tasks.quickCreateTitle);
  }

  function handleTaskDrop(draggedId: string, targetIndex: number) {
    if (!canReorder) return;
    const draggedTask = tasks.tasks.find((task) => task.id === draggedId);
    if (!draggedTask) return;
    const siblings = draggedTask.parent_task_id
      ? (taskGroups.children.get(draggedTask.parent_task_id) ?? [])
      : taskGroups.roots;
    const from = siblings.findIndex((item) => item.id === draggedId);
    if (
      from < 0 ||
      targetIndex < 0 ||
      targetIndex >= siblings.length ||
      from === targetIndex
    ) {
      return;
    }
    const orderedTasks = moveTask(siblings, from, targetIndex);
    tasks.reorderMutation.mutate({
      parent_task_id: draggedTask.parent_task_id,
      task_ids: orderedTasks.map((item) => item.id),
    });
  }

  const childrenHidden =
    activeTask !== null && activeTask.parent_task_id === null;

  const ctxRef = useRef<TaskListContext>(null!);
  ctxRef.current = {
    canReorder,
    collapsedTasks,
    allTasksCollapsed,
    parentTaskIds,
    members: tasks.members,
    statuses: tasks.statuses,
    membersById: tasks.membersById,
    rowSelection,
    allTasks: tasks.tasks,
    byId: taskGroups.byId,
    visibleTasks,
    children: taskGroups.children,
    shortProjectKey,
    taskCodes,
    newTask: tasks.newTask,
    quickCreateOpen: tasks.quickCreateOpen,
    reorderPending: tasks.reorderPending,
    setRowSelection,
    setCollapsedTasks,
    setNewTask: tasks.setNewTask,
    openTaskDetail: setDetailTaskId,
    updateTask: tasks.updateTask,
    toggleAllTasks,
    childrenHidden,
  };

  return {
    tasks,
    taskGroups,
    taskCodes,
    shortProjectKey,
    search,
    setSearch,
    assigneeFilter,
    setAssigneeFilter,
    statusFilter,
    setStatusFilter,
    rowSelection,
    setRowSelection,
    collapsedTasks,
    activeTask,
    setActiveTask,
    detailTaskId,
    setDetailTaskId,
    dragRevision,
    setDragRevision,
    visibleTasks,
    canReorder,
    childrenHidden,
    submitNewTask,
    submitQuickTask,
    startTaskBetween,
    handleTaskDrop,
    ctxRef,
  };
}
