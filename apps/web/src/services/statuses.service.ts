import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createStatus,
  deleteStatus,
  listStatuses,
  reorderStatuses,
  updateStatus,
} from "@/api/endpoints/statuses";
import type { UUID } from "@/api/types/common";
import type { ProjectStatus } from "@/api/types/projects";
import { invalidateProjectTaskLists } from "./invalidation";
import { qk } from "./query-keys";

export function useProjectStatuses(projectId: UUID) {
  return useQuery({
    queryKey: qk.statuses(projectId),
    queryFn: () => listStatuses(projectId),
  });
}

// Status writes change the project's status list and every task view, since a
// task carries its status by id.
function useStatusMutation<TVariables>(
  projectId: UUID,
  mutationFn: (variables: TVariables) => Promise<unknown>,
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: qk.statuses(projectId) }),
        invalidateProjectTaskLists(client, projectId),
      ]),
  });
}

export function useCreateStatus(projectId: UUID) {
  return useStatusMutation(
    projectId,
    (body: Pick<ProjectStatus, "name" | "color" | "category">) =>
      createStatus(projectId, body),
  );
}

export function useUpdateStatus(projectId: UUID) {
  return useStatusMutation(
    projectId,
    ({
      id,
      changes,
    }: {
      id: UUID;
      changes: Partial<
        Pick<ProjectStatus, "name" | "color" | "category" | "position">
      >;
    }) => updateStatus(projectId, id, changes),
  );
}

export function useDeleteStatus(projectId: UUID) {
  return useStatusMutation(
    projectId,
    ({ id, moveTo }: { id: UUID; moveTo?: UUID }) =>
      deleteStatus(projectId, id, moveTo),
  );
}

export function useReorderStatuses(projectId: UUID) {
  return useStatusMutation(projectId, (orderedIds: UUID[]) =>
    reorderStatuses(projectId, orderedIds),
  );
}
