import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useMemo } from "react";

import {
  archiveTask,
  createTask,
  deleteTask,
  getTask,
  listAllTasks,
  listMyTasks,
  listTasks,
  reorderTasks,
  updateTask as requestUpdateTask,
} from "@/api/endpoints/tasks";
import type { UUID } from "@/api/types/common";
import type { ProjectStatus } from "@/api/types/projects";
import type { Task, TaskCreate, TaskUpdate } from "@/api/types/tasks";
import type { User } from "@/api/types/users";
import {
  invalidateProjectTaskLists,
  invalidateTaskViews,
} from "./invalidation";
import { useProjectMembers } from "./members.service";
import { qk } from "./query-keys";
import { useProjectStatuses } from "./statuses.service";
import { buildTaskCodes } from "@/utils/task-code";

// Every task of a project, all pages, as the board/timeline/archive views need
// it. The detail panel reads one task through `useTask`.
export function useProjectTasks(projectId: UUID) {
  return useQuery({
    queryKey: qk.tasks(projectId),
    queryFn: () => listAllTasks(projectId),
  });
}

// Số việc mỗi cột tải một lần. Bấm "Tải thêm" thì tăng dần, nên dự án lớn
// không phải tải hết mọi việc ngay từ đầu.
export const BOARD_PAGE_SIZE = 40;

export type BoardColumnFilters = {
  q?: string;
  unassigned?: boolean;
  assigneeId?: UUID | null;
};

// Một query cho mỗi cột của board: lọc theo trạng thái ở server, chỉ tải
// `limit` việc đầu tiên. Đổi bộ lọc hoặc bấm "Tải thêm" sẽ đổi query key.
export function useBoardColumns(
  projectId: UUID,
  statuses: ProjectStatus[],
  filters: BoardColumnFilters,
  limits: Record<string, number>,
) {
  return useQueries({
    queries: statuses.map((status) => {
      const limit = limits[status.id] ?? BOARD_PAGE_SIZE;
      return {
        queryKey: qk.boardColumn(projectId, status.id, filters, limit),
        queryFn: () =>
          listTasks(projectId, {
            statusId: status.id,
            limit,
            filters: {
              q: filters.q,
              unassigned: filters.unassigned,
              assignee_ids: filters.assigneeId ? [filters.assigneeId] : undefined,
            },
          }),
      };
    }),
  });
}

// What every task view (list, board, timeline, detail) starts from.
export function useProjectTaskData(projectId: UUID) {  const tasksQuery = useProjectTasks(projectId);
  const membersQuery = useProjectMembers(projectId);
  const statusesQuery = useProjectStatuses(projectId);
  const tasks = tasksQuery.data ?? [];
  const members = membersQuery.data ?? [];
  const membersById = useMemo(
    () =>
      new Map<UUID, User>(
        (membersQuery.data ?? []).map((member): [UUID, User] => [
          member.id,
          member,
        ]),
      ),
    [membersQuery.data],
  );

  return {
    tasks,
    members,
    statuses: statusesQuery.data ?? [],
    membersById,
    isPending:
      tasksQuery.isPending || membersQuery.isPending || statusesQuery.isPending,
    error: tasksQuery.error ?? membersQuery.error ?? statusesQuery.error,
    refetch: () =>
      Promise.all([
        tasksQuery.refetch(),
        membersQuery.refetch(),
        statusesQuery.refetch(),
      ]),
  };
}

export function useTask(projectId: UUID, taskId: UUID | null) {
  return useQuery({
    queryKey: qk.task(projectId, taskId ?? ""),
    queryFn: () => getTask(projectId, taskId!),
    enabled: !!taskId,
  });
}

export function useMyTasks(limit = 100) {
  return useQuery({
    queryKey: qk.myTasks,
    queryFn: () => listMyTasks(limit),
  });
}

// Mã hiển thị của các task nằm ngoài trang dự án (Hộp thư, Việc của tôi).
// Dùng chung query key với `useProjectTasks` nên tận dụng cache.
export function useTaskCodes(
  projects: { id: UUID; project_key: string }[],
) {
  const unique = useMemo(() => {
    const byId = new Map<UUID, string>();
    for (const project of projects) {
      if (!byId.has(project.id)) byId.set(project.id, project.project_key);
    }
    return [...byId.entries()];
  }, [projects]);
  const queries = useQueries({
    queries: unique.map(([projectId]) => ({
      queryKey: qk.tasks(projectId),
      queryFn: () => listAllTasks(projectId),
    })),
  });
  return useMemo(() => {
    const codes = new Map<UUID, string>();
    unique.forEach(([, projectKey], index) => {
      const tasks = queries[index]?.data ?? [];
      for (const [taskId, code] of buildTaskCodes(tasks, projectKey)) {
        codes.set(taskId, code);
      }
    });
    return codes;
  }, [unique, queries]);
}

export function useArchivedTasks(projectId: UUID) {
  return useQuery({
    queryKey: qk.archivedTasks(projectId),
    queryFn: () => listAllTasks(projectId, true),
    select: (tasks) => tasks.filter((task) => task.archived_at),
  });
}

export function useUpdateTask(projectId: UUID, statuses: ProjectStatus[] = []) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, changes }: { taskId: UUID; changes: TaskUpdate }) =>
      requestUpdateTask(projectId, taskId, changes),
    onMutate: async ({ taskId, changes }) => {
      const queryKey = qk.tasks(projectId);
      await client.cancelQueries({ queryKey });
      const previousTasks = client.getQueryData<Task[]>(queryKey);
      const previousTask = previousTasks?.find((task) => task.id === taskId);
      const { label_ids: _labelIds, ...taskChanges } = changes;
      const nextStatus = statuses.find(
        (status) => status.id === changes.status_id,
      );
      const optimisticTask = previousTask
        ? {
            ...previousTask,
            ...taskChanges,
            status: nextStatus?.key ?? previousTask.status,
            reporter_id: changes.reporter_id ?? previousTask.reporter_id,
          }
        : undefined;
      client.setQueryData<Task[]>(queryKey, (tasks) =>
        tasks?.map((task) =>
          task.id === taskId && optimisticTask ? optimisticTask : task,
        ),
      );
      return { previousTask, optimisticTask };
    },
    onError: (_error, { taskId, changes }, context) => {
      const previousTask = context?.previousTask;
      const optimisticTask = context?.optimisticTask;
      if (!previousTask || !optimisticTask) return;
      client.setQueryData<Task[]>(qk.tasks(projectId), (tasks) =>
        tasks?.map((task) => {
          if (task.id !== taskId) return task;
          const restored = { ...task };
          for (const key of Object.keys(changes) as (keyof TaskUpdate)[]) {
            if (key === "label_ids") continue;
            if (task[key] === optimisticTask[key]) {
              Object.assign(restored, { [key]: previousTask[key] });
            }
          }
          if (
            changes.status_id &&
            task.status_id === optimisticTask.status_id
          ) {
            restored.status = previousTask.status;
          }
          return restored;
        }),
      );
    },
    onSuccess: (updatedTask) => {
      client.setQueryData<Task[]>(qk.tasks(projectId), (tasks) =>
        tasks?.map((task) => (task.id === updatedTask.id ? updatedTask : task)),
      );
    },
    onSettled: (_result, _error, { taskId }) =>
      invalidateTaskViews(client, projectId, taskId),
  });
}

export function useReorderTasks(projectId: UUID) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof reorderTasks>[1]) =>
      reorderTasks(projectId, body),
    onMutate: async ({ parent_task_id, task_ids }) => {
      const queryKey = qk.tasks(projectId);
      await client.cancelQueries({ queryKey });
      const previousTasks = client.getQueryData<Task[]>(queryKey);
      const positions = new Map<UUID, number>(
        task_ids.map((id, index): [UUID, number] => [id, index]),
      );
      client.setQueryData<Task[]>(queryKey, (tasks) =>
        tasks?.map((task) =>
          task.parent_task_id === parent_task_id && positions.has(task.id)
            ? { ...task, position: positions.get(task.id) ?? task.position }
            : task,
        ),
      );
      return { previousTasks };
    },
    onError: (_error, _variables, context) => {
      if (context?.previousTasks) {
        client.setQueryData(qk.tasks(projectId), context.previousTasks);
      }
    },
    onSettled: () => invalidateProjectTaskLists(client, projectId),
  });
}

export function useCreateTask(projectId: UUID) {
  const client = useQueryClient();
  const reorderMutation = useReorderTasks(projectId);
  return useMutation({
    mutationFn: ({
      body,
    }: {
      body: TaskCreate;
      insertBeforeTaskId?: UUID;
    }) => createTask(projectId, body),
    onSuccess: (createdTask, { insertBeforeTaskId }) => {
      const queryKey = qk.tasks(projectId);
      const updatedTasks = [
        ...(client.getQueryData<Task[]>(queryKey) ?? []),
        createdTask,
      ];
      client.setQueryData(queryKey, updatedTasks);
      if (insertBeforeTaskId) {
        const taskIds = updatedTasks
          .filter((task) => task.parent_task_id === createdTask.parent_task_id)
          .sort((left, right) => left.position - right.position)
          .map((task) => task.id)
          .filter((taskId) => taskId !== createdTask.id);
        const insertIndex = taskIds.indexOf(insertBeforeTaskId);
        if (insertIndex >= 0) {
          taskIds.splice(insertIndex, 0, createdTask.id);
          reorderMutation.mutate({
            parent_task_id: createdTask.parent_task_id,
            task_ids: taskIds,
          });
        }
      }
      void invalidateProjectTaskLists(client, projectId);
    },
  });
}

export function useArchiveTask(projectId: UUID) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      taskId,
      archived,
    }: {
      taskId: UUID;
      archived: boolean;
    }) => archiveTask(projectId, taskId, archived),
    onSuccess: (updated) => {
      client.setQueryData(qk.task(projectId, updated.id), updated);
      return invalidateTaskViews(client, projectId, updated.id);
    },
  });
}

export function useBulkTasks(projectId: UUID) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({
      taskIds,
      changes,
    }: {
      taskIds: UUID[];
      changes?: TaskUpdate;
    }) => {
      const results = await Promise.allSettled(
        taskIds.map((id) =>
          changes
            ? requestUpdateTask(projectId, id, changes)
            : deleteTask(projectId, id),
        ),
      );
      return results.map((result, index) => ({ id: taskIds[index], result }));
    },
    onSettled: () => invalidateProjectTaskLists(client, projectId),
  });
}
