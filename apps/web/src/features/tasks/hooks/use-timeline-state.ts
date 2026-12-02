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
import { moveSelectedTasks, moveTask } from "../utils/task-list";
import {
  collapsibleTaskIds,
  displayedRowsFor,
  draftPositionFor,
  hiddenChildIdFor,
  matchesTaskSearch,
  visibleTaskRows,
} from "../utils/task-view";
import { useProjectTasks } from "./use-project-tasks";
import type { TaskListContext } from "../components/task-list-types";
import { buildTaskCodes } from "@/utils/task-code";
import { DAY_MS, getTimelineDays, monthSegments, quarterSegments, scaleOptions, timelineGrid, weekSegments, type TimelineScale } from "../components/timeline/timeline-scale";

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
  const [dragError, setDragError] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const taskData = useProjectTasks(projectId);
  const { tasks } = taskData;

  const taskGroups = useMemo(() => groupTasks(tasks), [tasks]);
  const taskCodes = useMemo(
    () => buildTaskCodes(tasks, projectKey),
    [tasks, projectKey],
  );
  const parentTaskIds = collapsibleTaskIds(taskGroups);
  const allTasksCollapsed =
    parentTaskIds.length > 0 &&
    parentTaskIds.every((taskId) => collapsedTasks[taskId]);

  const normalizedSearch = useDeferredSearch(search);
  const visibleTasks = useMemo(() => {
    const matches = (task: Task) =>
      matchesTaskSearch(task, normalizedSearch) &&
      (statusFilter === "all" || task.status_id === statusFilter) &&
      (assigneeFilter === "all" ||
        (assigneeFilter === "unassigned"
          ? task.assignee_id === null
          : task.assignee_id === assigneeFilter));
    return visibleTaskRows(taskGroups, matches, normalizedSearch ? {} : collapsedTasks);
  }, [
    taskGroups,
    normalizedSearch,
    statusFilter,
    assigneeFilter,
    collapsedTasks,
  ]);

  const canReorder =
    !normalizedSearch && statusFilter === "all" && assigneeFilter === "all";
  useEffect(() => {
    const visible = new Set(visibleTasks.map((task) => task.id));
    setRowSelection((selected) => {
      const entries = Object.entries(selected).filter(([id]) => visible.has(id));
      return entries.length === Object.keys(selected).length ? selected : Object.fromEntries(entries);
    });
  }, [visibleTasks]);
  const hiddenChildId = hiddenChildIdFor(activeTask);
  const childrenHidden = hiddenChildId !== null;
  const displayedRows = displayedRowsFor(visibleTasks, hiddenChildId);

  const timeline = useMemo(() => getTimelineDays(tasks, scale), [tasks, scale]);
  const dayWidth =
    scaleOptions.find((option) => option.value === scale)?.dayWidth ?? 40;
  const timelineWidth = timeline.days.length * dayWidth;
  const { gridStyle, rowGridStyle } = timelineGrid(timeline.days, dayWidth);
  const keyPrefix = projectKeyPrefix(projectKey);
  const todayOffset = Math.floor(
    (timeline.today.getTime() - timeline.first.getTime()) / DAY_MS,
  );

  function scrollToToday() {
    scrollRef.current?.scrollTo({
      left: Math.max(0, todayOffset * dayWidth),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  // Lần đầu mở timeline: đặt "hôm nay" vào khung nhìn thay vì bắt đầu ở ngày
  // sớm nhất của dự án.
  const scrolledToToday = useRef(false);
  useEffect(() => {
    if (scrolledToToday.current) return;
    const container = scrollRef.current;
    if (!container) return;
    requestAnimationFrame(() => {
      container.scrollLeft = Math.max(
        0,
        todayOffset * dayWidth - dayWidth * 6,
      );
      scrolledToToday.current = true;
    });
  }, [todayOffset, dayWidth]);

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
    if (nextTask?.parent_task_id === task.id) {
      nextTask = visibleTasks.slice(visibleTasks.indexOf(nextTask)).find(
        (item) => item.parent_task_id !== task.id,
      );
    }
    const siblings = task.parent_task_id
      ? taskGroups.children.get(task.parent_task_id) ?? []
      : taskGroups.roots;
    const index = siblings.findIndex((item) => item.id === task.id);
    taskData.setNewTask({
      ...draftPositionFor(task, nextTask, taskGroups.byId),
      insertBeforeTaskId: index >= 0 ? siblings[index + 1]?.id : undefined,
      displayBeforeTaskId: nextTask?.id,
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
    setDragError("");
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
    const selected = visibleTasks.filter((task) => rowSelection[task.id]);
    if (rowSelection[draggedId] && selected.some((task) => task.parent_task_id !== draggedTask.parent_task_id)) {
      setDragError("Chỉ có thể di chuyển cùng lúc các công việc cùng cấp và cùng công việc cha.");
      return;
    }
    const orderedTasks = rowSelection[draggedId]
      ? moveSelectedTasks(siblings, new Set(selected.map((task) => task.id)), from, targetIndex)
      : moveTask(siblings, from, targetIndex);
    taskData.reorderMutation.mutate({
      parent_task_id: draggedTask.parent_task_id,
      task_ids: orderedTasks.map((task) => task.id),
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
    shortProjectKey: keyPrefix,
    taskCodes,
    newTask: taskData.newTask,
    quickCreateOpen: taskData.quickCreateOpen,
    reorderPending: taskData.reorderPending,
    setRowSelection,
    setCollapsedTasks,
    setNewTask: taskData.setNewTask,
    openTaskDetail: setDetailTaskId,
    updateTask: taskData.updateTask,
    updateTaskAsync: taskData.updateTaskAsync,
    toggleAllTasks,
    childrenHidden,
    hiddenChildId,
  };


  const segments =
    scale === "weeks"
      ? weekSegments(timeline.days)
      : scale === "quarters"
        ? quarterSegments(timeline.days)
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
    dragError,
    setDragRevision,
    scrollRef,
    taskData,
    tasks,
    taskGroups,
    taskCodes,
    visibleTasks,
    canReorder,
    hiddenChildId,
    displayedRows,
    timeline,
    dayWidth,
    timelineWidth,
    gridStyle,
    rowGridStyle,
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
