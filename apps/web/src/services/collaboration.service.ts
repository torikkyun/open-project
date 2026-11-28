import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createAttachment,
  deleteAttachment,
  listAttachments,
} from "@/api/endpoints/attachments";
import {
  createChecklist,
  createChecklistItem,
  deleteChecklist,
  deleteChecklistItem,
  listChecklists,
  updateChecklist,
  updateChecklistItem,
} from "@/api/endpoints/checklists";
import {
  createComment,
  deleteComment,
  listComments,
  updateComment,
} from "@/api/endpoints/comments";
import { listFeed } from "@/api/endpoints/feed";
import { createLink, deleteLink, listLinks } from "@/api/endpoints/task-links";
import {
  listAllTasks,
  updateTask as requestUpdateTask,
} from "@/api/endpoints/tasks";
import { listWatchers, updateWatcher } from "@/api/endpoints/watchers";
import type { UUID } from "@/api/types/common";
import type { LinkKind, Task } from "@/api/types/tasks";
import { invalidateNotifications } from "./invalidation";
import { qk } from "./query-keys";

export function useTaskComments(projectId: UUID, taskId: UUID) {
  return useQuery({
    queryKey: qk.comments(projectId, taskId),
    queryFn: () => listComments(projectId, taskId),
  });
}

export function useTaskFeed(projectId: UUID, taskId: UUID) {
  return useQuery({
    queryKey: qk.feed(projectId, taskId),
    queryFn: () => listFeed(projectId, taskId),
  });
}

export function useCreateComment(projectId: UUID, taskId: UUID) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      body,
      replyToId,
    }: {
      body: string;
      replyToId?: UUID | null;
    }) =>
      createComment(projectId, taskId, {
        body,
        reply_to_id: replyToId ?? null,
      }),
    onSuccess: (comment) => {
      client.setQueryData<CommentList>(qk.comments(projectId, taskId), (comments) => [
        ...(comments ?? []),
        comment,
      ]);
      void client.invalidateQueries({
        queryKey: qk.collaboration(projectId, taskId),
      });
      void invalidateNotifications(client);
    },
  });
}

export function useUpdateComment(projectId: UUID, taskId: UUID) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ commentId, body }: { commentId: UUID; body: string }) =>
      updateComment(projectId, taskId, commentId, body),
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: qk.comments(projectId, taskId) }),
        client.invalidateQueries({
          queryKey: qk.collaboration(projectId, taskId),
        }),
      ]),
  });
}

export function useDeleteComment(projectId: UUID, taskId: UUID) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (commentId: UUID) =>
      deleteComment(projectId, taskId, commentId),
    onSuccess: (_result, commentId) => {
      client.setQueryData<CommentList>(
        qk.comments(projectId, taskId),
        (comments) =>
          comments?.filter(
            (comment) =>
              comment.id !== commentId && comment.reply_to_id !== commentId,
          ),
      );
      return Promise.all([
        client.invalidateQueries({ queryKey: qk.comments(projectId, taskId) }),
        client.invalidateQueries({
          queryKey: qk.collaboration(projectId, taskId),
        }),
      ]);
    },
  });
}

type CommentList = Awaited<ReturnType<typeof listComments>>;

export function useChecklists(projectId: UUID, taskId: UUID) {
  return useQuery({
    queryKey: qk.checklists(projectId, taskId),
    queryFn: () => listChecklists(projectId, taskId),
  });
}

export function useTaskLinks(projectId: UUID, taskId: UUID) {
  return useQuery({
    queryKey: qk.taskLinks(projectId, taskId),
    queryFn: () => listLinks(projectId, taskId),
  });
}

export function useTaskWatchers(projectId: UUID, taskId: UUID) {
  return useQuery({
    queryKey: qk.taskWatchers(projectId, taskId),
    queryFn: () => listWatchers(projectId, taskId),
  });
}

// The link picker needs every task of the project; it shares the task list
// cache with the views instead of fetching a page of its own.
export function useCollaborationTasks(projectId: UUID) {
  return useQuery({
    queryKey: qk.tasks(projectId),
    queryFn: () => listAllTasks(projectId),
  });
}

// Every collaboration write refreshes the same two query roots.
function useCollaborationMutation<TVariables>(
  projectId: UUID,
  taskId: UUID,
  mutationFn: (variables: TVariables) => Promise<unknown>,
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({
          queryKey: qk.collaboration(projectId, taskId),
        }),
        client.invalidateQueries({ queryKey: qk.tasks(projectId) }),
      ]),
  });
}

export function useCreateChecklist(projectId: UUID, taskId: UUID) {
  return useCollaborationMutation(projectId, taskId, (title: string) =>
    createChecklist(projectId, taskId, title),
  );
}

export function useUpdateChecklist(projectId: UUID, taskId: UUID) {
  return useCollaborationMutation(
    projectId,
    taskId,
    ({ id, title }: { id: UUID; title: string }) =>
      updateChecklist(projectId, taskId, id, title),
  );
}

export function useDeleteChecklist(projectId: UUID, taskId: UUID) {
  return useCollaborationMutation(projectId, taskId, (id: UUID) =>
    deleteChecklist(projectId, taskId, id),
  );
}

export function useCreateChecklistItem(projectId: UUID, taskId: UUID) {
  return useCollaborationMutation(
    projectId,
    taskId,
    ({ checklistId, content }: { checklistId: UUID; content: string }) =>
      createChecklistItem(projectId, taskId, checklistId, content),
  );
}

export function useUpdateChecklistItem(projectId: UUID, taskId: UUID) {
  return useCollaborationMutation(
    projectId,
    taskId,
    ({
      checklistId,
      itemId,
      changes,
    }: {
      checklistId: UUID;
      itemId: UUID;
      changes: { content?: string; done?: boolean; position?: number };
    }) => updateChecklistItem(projectId, taskId, checklistId, itemId, changes),
  );
}

export function useDeleteChecklistItem(projectId: UUID, taskId: UUID) {
  return useCollaborationMutation(
    projectId,
    taskId,
    ({ checklistId, itemId }: { checklistId: UUID; itemId: UUID }) =>
      deleteChecklistItem(projectId, taskId, checklistId, itemId),
  );
}

export function useCreateTaskLink(projectId: UUID, taskId: UUID) {
  return useCollaborationMutation(
    projectId,
    taskId,
    ({ targetTaskId, kind }: { targetTaskId: UUID; kind: LinkKind }) =>
      createLink(projectId, taskId, targetTaskId, kind),
  );
}

export function useDeleteTaskLink(projectId: UUID, taskId: UUID) {
  return useCollaborationMutation(projectId, taskId, (id: UUID) =>
    deleteLink(projectId, taskId, id),
  );
}

export function useUpdateTaskWatcher(projectId: UUID, taskId: UUID) {
  return useCollaborationMutation(projectId, taskId, (subscribed: boolean) =>
    updateWatcher(projectId, taskId, subscribed),
  );
}

export function useTaskLabelsMutation(projectId: UUID, taskId: UUID) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (labelIds: UUID[]) =>
      requestUpdateTask(projectId, taskId, { label_ids: labelIds }),
    onSuccess: async (updated) => {
      client.setQueryData<Task[]>(qk.tasks(projectId), (tasks) =>
        tasks?.map((item) =>
          item.id === taskId ? { ...item, labels: updated.labels } : item,
        ),
      );
      client.setQueryData<Task>(qk.task(projectId, taskId), (item) =>
        item ? { ...item, labels: updated.labels } : item,
      );
      await Promise.all([
        client.invalidateQueries({ queryKey: qk.tasks(projectId) }),
        client.invalidateQueries({ queryKey: qk.task(projectId, taskId) }),
        client.invalidateQueries({ queryKey: qk.filteredTasks(projectId) }),
        client.invalidateQueries({ queryKey: qk.myTasks }),
        client.invalidateQueries({
          queryKey: qk.collaboration(projectId, taskId),
        }),
      ]);
    },
  });
}

export function useTaskAttachments(projectId: UUID, taskId: UUID) {
  return useQuery({
    queryKey: qk.attachments(projectId, taskId),
    queryFn: () => listAttachments(projectId, taskId),
  });
}

export function useUploadAttachment(
  projectId: UUID,
  taskId: UUID,
  commentId?: UUID,
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (file: File) =>
      createAttachment(projectId, taskId, file, commentId),
    onSuccess: () =>
      client.invalidateQueries({ queryKey: qk.attachments(projectId, taskId) }),
  });
}

export function useDeleteAttachment(projectId: UUID, taskId: UUID) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (attachmentId: UUID) =>
      deleteAttachment(projectId, taskId, attachmentId),
    onSuccess: () =>
      client.invalidateQueries({ queryKey: qk.attachments(projectId, taskId) }),
  });
}
