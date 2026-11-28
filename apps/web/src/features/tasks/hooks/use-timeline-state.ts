import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";

import type { UUID } from "@/api/types/common";
import type { Task } from "@/api/types/tasks";
import { groupTasks } from "../utils/task";
import { projectKeyPrefix } from "@/utils/project-key";
import { useDeferredSearch } from "@/hooks/use-deferred-search";
import { moveTask } from "../utils/task-list";
import { useProjectTasks } from "./use-project-tasks";
import type { TaskListContext } from "../components/task-list-types";
import { DAY_MS, getTimelineDays, monthSegments, scaleOptions, weekSegments, type TimelineScale } from "../components/timeline/timeline-scale";

export function useTimelineState(projectId: UUID, projectKey: string) {
  const [scale, setScale] = useState<TimelineScale>("weeks");
  const [search, setSearch] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [collapsedTasks, setCollapsedTasks] = useState<Record<UUID, true>>({});
  const [rowSelection, setRowSelection] = useState<Record<string, true>>({});
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [detailTaskId, setDetailTaskId] = useState<UUID | null>(null);
  const [dragRevision, setDragRevision] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const leftColumnRef = useRef<HTMLDivElement>(null);

  const taskData = useProjectTasks(projectId);
  const { tasks } = taskData;

  const taskGroups = useMemo(() => groupTasks(tasks), [tasks]);
  const memberItems = useMemo(
    () => ["", ...taskData.members.map((member) => member.id)],
    [taskData.members],
  );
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
  const childrenHidden =
    activeTask !== null && activeTask.parent_task_id === null;
  const displayedRows = childrenHidden
    ? visibleTasks.filter((task) => task.parent_task_id !== activeTask!.id)
    : visibleTasks;

  const timeline = useMemo(() => getTimelineDays(tasks, scale), [tasks, scale]);
  const dayWidth =
    scaleOptions.find((option) => option.value === scale)?.dayWidth ?? 40;
  const timelineWidth = timeline.days.length * dayWidth;
  const firstWeekOffset = timeline.days.findIndex(
    (day) => day.getUTCDay() === 1,
  );
  const gridStyle = {
    backgroundImage:
      "linear-gradient(to right, var(--border) 1px, transparent 1px)",
    backgroundSize: `${dayWidth * 7}px 100%`,
    backgroundPositionX: `${Math.max(0, firstWeekOffset) * dayWidth}px`,
  };
  const keyPrefix = projectKeyPrefix(projectKey);
  const todayOffset = Math.floor(
    (timeline.today.getTime() - timeline.first.getTime()) / DAY_MS,
  );

  function scrollToToday() {
    scrollRef.current
      ?.querySelector<HTMLElement>('[data-slot="table-container"]')
      ?.scrollTo({
        left: Math.max(0, todayOffset * dayWidth),
        behavior: "smooth",
      });
  }

  // Hai bảng là hai vùng cuộn riêng nên phải đồng bộ cuộn dọc để hàng không
  // lệch nhau; gộp vào một vùng cuộn chung sẽ bỏ được đoạn này.
  useEffect(() => {
    const left = leftColumnRef.current?.querySelector<HTMLElement>(
      '[data-slot="table-container"]',
    );
    const right = scrollRef.current?.querySelector<HTMLElement>(
      '[data-slot="table-container"]',
    );
    if (!left || !right) return;
    const follow = (source: HTMLElement, target: HTMLElement) => () => {
      target.scrollTop = source.scrollTop;
    };
    const fromLeft = follow(left, right);
    const fromRight = follow(right, left);
    left.addEventListener("scroll", fromLeft);
    right.addEventListener("scroll", fromRight);
    return () => {
      left.removeEventListener("scroll", fromLeft);
      right.removeEventListener("scroll", fromRight);
    };
  }, [taskData.isPending]);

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
    taskData.setNewTask({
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
    if (!taskData.newTask?.title.trim() || taskData.createPending) return;
    taskData.submitNewTask(taskData.newTask);
  }

  function handleTaskDrop(draggedId: string, targetIndex: number) {
    if (!canReorder) return;
    const draggedTask = tasks.find((task) => task.id === draggedId);
    if (!draggedTask) return;
    const siblings = draggedTask.parent_task_id
      ? (taskGroups.children.get(draggedTask.parent_task_id) ?? [])
      : taskGroups.roots;
    const from = siblings.findIndex((task) => task.id === draggedId);
    if (
      from < 0 ||
      targetIndex < 0 ||
      targetIndex >= siblings.length ||
      from === targetIndex
    ) {
      return;
    }
    taskData.reorderMutation.mutate({
      parent_task_id: draggedTask.parent_task_id,
      task_ids: moveTask(siblings, from, targetIndex).map((task) => task.id),
    });
  }

  function submitQuickTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    taskData.submitQuickTask(taskData.quickCreateTitle);
  }

  const ctxRef = useRef<TaskListContext>(null!);
  ctxRef.current = {
    canReorder,
    collapsedTasks,
    allTasksCollapsed,
    parentTaskIds,
    members: taskData.members,
    statuses: taskData.statuses,
    membersById: taskData.membersById,
    rowSelection,
    allTasks: tasks,
    byId: taskGroups.byId,
    visibleTasks,
    children: taskGroups.children,
    memberItems,
    shortProjectKey: keyPrefix,
    newTask: taskData.newTask,
    quickCreateOpen: taskData.quickCreateOpen,
    reorderPending: taskData.reorderPending,
    setRowSelection,
    setCollapsedTasks,
    setNewTask: taskData.setNewTask,
    openTaskDetail: setDetailTaskId,
    updateTask: taskData.updateTask,
    toggleAllTasks,
    childrenHidden,
  };


  const segments =
    scale === "weeks"
      ? weekSegments(timeline.days)
      : monthSegments(timeline.days);

  return {
    scale,
    setScale,
    search,
    setSearch,
    assigneeFilter,
    setAssigneeFilter,
    statusFilter,
    setStatusFilter,
    collapsedTasks,
    rowSelection,
    setRowSelection,
    activeTask,
    setActiveTask,
    detailTaskId,
    setDetailTaskId,
    dragRevision,
    setDragRevision,
    scrollRef,
    leftColumnRef,
    taskData,
    tasks,
    taskGroups,
    visibleTasks,
    canReorder,
    childrenHidden,
    displayedRows,
    timeline,
    dayWidth,
    timelineWidth,
    gridStyle,
    keyPrefix,
    todayOffset,
    scrollToToday,
    startTaskBetween,
    submitNewTask,
    handleTaskDrop,
    submitQuickTask,
    ctxRef,
    segments,
  };
}
