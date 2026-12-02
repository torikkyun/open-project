
import { DragDropProvider } from "@dnd-kit/react";
import { isSortable } from "@dnd-kit/react/sortable";




import type { UUID } from "@/api/types/common";












import { useTimelineState } from "../hooks/use-timeline-state";
import { useTimelineTable } from "../hooks/use-timeline-table";






import { QueryMessage } from "@/components/common/query-message";




import { TimelineTrack } from "./timeline/timeline-track";
import { TimelineList } from "./timeline/timeline-list";
import { TimelineToolbar } from "./timeline/timeline-toolbar";
import { QuickCreateFooter } from "./list/quick-create-footer";
import { TimelineDragOverlay } from "./timeline/timeline-drag-overlay";
import { taskCodeFor } from "@/utils/task-code";
import { TimelineNewTaskRow } from "./timeline/new-task-row";
import { NewTaskBarRow } from "./timeline/new-task-bar-row";
import { TimelineErrors } from "./timeline/timeline-errors";
import { TimelineDetailSheet } from "./timeline/timeline-detail-sheet";
import { TaskBulkActions } from "./task-bulk-actions";
import { TimelineLegend } from "./timeline/timeline-legend";

export function ProjectTimeline({
  projectId,
  projectKey,
}: {
  projectId: UUID;
  projectKey: string;
}) {
  const {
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
  } = useTimelineState(projectId, projectKey);

  const { columns, table, headerRows } = useTimelineTable({
    ctxRef,
    visibleTasks,
    rowSelection,
    setRowSelection,
  });


  const detailTask = tasks.find((task) => task.id === detailTaskId) ?? null;
  const detailParentTask = detailTask?.parent_task_id
    ? (taskGroups.byId.get(detailTask.parent_task_id) ?? null)
    : null;

  const newTaskRow = taskData.newTask ? (
    <TimelineNewTaskRow tasks={taskData} onSubmit={() => submitNewTask()} />
  ) : null;
  const timelineNewTaskRow = taskData.newTask ? (
    <NewTaskBarRow timelineWidth={timelineWidth} gridStyle={gridStyle} />
  ) : null;

  if (taskData.isPending || taskData.error) {
    return <QueryMessage error={taskData.error} pending={taskData.isPending} />;
  }

  return (
    <DragDropProvider
      onDragStart={({ operation }) => {
        const sourceId = operation.source?.id;
        if (typeof sourceId !== "string") return;
        setActiveTask(tasks.find((task) => task.id === sourceId) ?? null);
      }}
      onDragEnd={({ operation, canceled }) => {
        setActiveTask(null);
        setDragRevision((revision) => revision + 1);
        const source = operation.source;
        if (
          canceled ||
          !source ||
          typeof source.id !== "string" ||
          !isSortable(source)
        ) {
          return;
        }
        handleTaskDrop(source.id, source.index);
      }}
    >
      <div className="flex min-h-0 min-w-0 max-w-full flex-1 gap-3 overflow-hidden">
        <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-2 overflow-hidden p-1.5">
        <TimelineToolbar
          search={search}
          onSearchChange={setSearch}
          assigneeFilter={assigneeFilter}
          onAssigneeChange={setAssigneeFilter}
          statusFilter={statusFilter}
          onStatusChange={setStatusFilter}
          members={taskData.members}
          statuses={taskData.statuses}
          scale={scale}
          onScaleChange={setScale}
          onToday={scrollToToday}
        />

        <TimelineErrors tasks={taskData} />
        <TimelineLegend tasks={visibleTasks} onOpenTask={setDetailTaskId} />
        <TaskBulkActions
          projectId={projectId}
          tasks={visibleTasks.filter((task) => rowSelection[task.id])}
          statuses={taskData.statuses}
          members={taskData.members}
          setSelection={setRowSelection}
        />
        {dragError && <p className="text-sm text-destructive" role="alert">{dragError}</p>}

        <div
          ref={scrollRef}
          className="min-h-0 min-w-0 flex-1 overflow-auto overscroll-contain"
        >
          <div className="flex w-max min-w-full">
            <TimelineList
              taskData={taskData}
              table={table}
              dragRevision={dragRevision}
              headerRows={headerRows}
              columns={columns}
              visibleTasks={visibleTasks}
              taskGroups={taskGroups}
              activeTask={activeTask}
              canReorder={canReorder}
              hiddenChildId={hiddenChildId}
              newTaskRow={newTaskRow}
              startTaskBetween={startTaskBetween}
            />

            <TimelineTrack
              timeline={timeline}
              segments={segments}
              scale={scale}
              dayWidth={dayWidth}
              timelineWidth={timelineWidth}
              gridStyle={gridStyle}
              rowGridStyle={rowGridStyle}
              todayOffset={todayOffset}
              displayedRows={displayedRows}
              statuses={taskData.statuses}
              newTask={taskData.newTask}
              newTaskBarRow={timelineNewTaskRow}
              onOpenTask={setDetailTaskId}
            />
          </div>
        </div>

        <QuickCreateFooter
          tasks={taskData}
          visibleCount={visibleTasks.length}
          filtered={Boolean(search.trim()) || assigneeFilter !== "all" || statusFilter !== "all"}
          selectedCount={visibleTasks.filter((task) => rowSelection[task.id]).length}
          onSubmit={submitQuickTask}
        />
        </section>
      </div>
      <TimelineDetailSheet
        projectId={projectId}
        projectKey={keyPrefix}
        task={detailTask}
        parentTask={detailParentTask}
        code={
          detailTask
            ? taskCodeFor(taskCodes, detailTask, keyPrefix)
            : undefined
        }
        parentCode={
          detailParentTask
            ? taskCodeFor(taskCodes, detailParentTask, keyPrefix)
            : undefined
        }
        members={taskData.members}
        membersById={taskData.membersById}
        updateTask={taskData.updateTask}
        onClose={() => setDetailTaskId(null)}
        error={taskData.updateError}
      />
      <TimelineDragOverlay
        activeTask={activeTask}
        keyPrefix={keyPrefix}
        codes={taskCodes}
        collapsedTasks={collapsedTasks}
        childrenByParent={taskGroups.children}
      />
    </DragDropProvider>
  );
}
