import { useState } from "react";
import type { UUID } from "@/api/types/common";
import type { TaskUpdate } from "@/api/types/tasks";
import {
  useCreateTask,
  useProjectTaskData,
  useReorderTasks,
  useUpdateTask,
} from "@/services/tasks.service";
import type { TaskDraft } from "../components/task-list-types";
import { dateValue } from "../utils/task-dates";

export function useProjectTasks(projectId: UUID) {  const taskData = useProjectTaskData(projectId);
  const [newTask, setNewTask] = useState<TaskDraft | null>(null);
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [quickCreateTitle, setQuickCreateTitle] = useState("");

  const updateMutation = useUpdateTask(projectId, taskData.statuses);
  const reorderMutation = useReorderTasks(projectId);
  const createMutation = useCreateTask(projectId);

  const resetDraft = () => {
    setNewTask(null);
    setQuickCreateOpen(false);
    setQuickCreateTitle("");
  };

  const updateTask = (taskId: UUID, changes: TaskUpdate) => {
    updateMutation.mutate({ taskId, changes });
  };

  const submitNewTask = (draft: TaskDraft) => {
    if (!draft.title.trim() || createMutation.isPending) return;
    createMutation.mutate(
      {
        body: {
          title: draft.title.trim(),
          description: null,
          priority: draft.priority,
          start_at: dateValue(draft.startAt),
          due_at: dateValue(draft.dueAt),
          assignee_id: draft.assigneeId || null,
          reporter_id: draft.reporterId || null,
          parent_task_id: draft.parentTaskId,
        },
        insertBeforeTaskId: draft.insertBeforeTaskId,
      },
      { onSuccess: resetDraft },
    );
  };

  const submitQuickTask = (title: string, statusId?: UUID) => {
    const trimmed = title.trim();
    if (!trimmed || createMutation.isPending) return;
    createMutation.mutate(
      {
        body: {
          title: trimmed,
          description: null,
          status_id: statusId,
          priority: "none",
          start_at: null,
          due_at: null,
          assignee_id: null,
          parent_task_id: null,
        },
      },
      { onSuccess: resetDraft },
    );
  };

  return {
    tasks: taskData.tasks,
    members: taskData.members,
    statuses: taskData.statuses,
    membersById: taskData.membersById,
    isPending: taskData.isPending,
    error: taskData.error,
    refetch: taskData.refetch,
    newTask,
    setNewTask,
    quickCreateOpen,
    setQuickCreateOpen,
    quickCreateTitle,
    setQuickCreateTitle,
    updateTask,
    updateTaskAsync: (taskId: UUID, changes: TaskUpdate) =>
      updateMutation.mutateAsync({ taskId, changes }),
    submitNewTask,
    submitQuickTask,
    updateError: updateMutation.error,
    reorderError: reorderMutation.error,
    createError: createMutation.error,
    createPending: createMutation.isPending,
    reorderPending: reorderMutation.isPending,
    reorderMutation,
  };
}

export type ProjectTasksState = ReturnType<typeof useProjectTasks>;
