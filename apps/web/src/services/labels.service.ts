import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createLabel,
  deleteLabel,
  listLabels,
  updateLabel,
} from "@/api/endpoints/labels";
import type { UUID } from "@/api/types/common";
import type { Label } from "@/api/types/projects";
import { invalidateProjectTaskLists } from "./invalidation";
import { qk } from "./query-keys";

export function useProjectLabels(projectId: UUID) {
  return useQuery({
    queryKey: qk.labels(projectId),
    queryFn: () => listLabels(projectId),
  });
}

function useLabelMutation<TVariables>(
  projectId: UUID,
  mutationFn: (variables: TVariables) => Promise<unknown>,
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: qk.labels(projectId) }),
        invalidateProjectTaskLists(client, projectId),
      ]),
  });
}

export function useCreateLabel(projectId: UUID) {
  return useLabelMutation(projectId, (body: Pick<Label, "name" | "color">) =>
    createLabel(projectId, body),
  );
}

export function useUpdateLabel(projectId: UUID) {
  return useLabelMutation(
    projectId,
    ({ id, changes }: { id: UUID; changes: Partial<Pick<Label, "name" | "color">> }) =>
      updateLabel(projectId, id, changes),
  );
}

export function useDeleteLabel(projectId: UUID) {
  return useLabelMutation(projectId, (id: UUID) => deleteLabel(projectId, id));
}
