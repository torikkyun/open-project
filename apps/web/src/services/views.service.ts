import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createView,
  deleteView,
  listViews,
  updateView,
} from "@/api/endpoints/views";
import { listAllTasks, listTasks } from "@/api/endpoints/tasks";
import type { UUID } from "@/api/types/common";
import type { ProjectView, ViewFilters } from "@/api/types/projects";
import { qk } from "./query-keys";

type ViewType = ProjectView["view_type"];

export function useProjectViews(projectId: UUID) {
  return useQuery({
    queryKey: qk.views(projectId),
    queryFn: () => listViews(projectId),
  });
}

// A saved view renders every task matching its filters: a page for the list
// layout, all pages for board, timeline and calendar.
export function useViewTasks({
  projectId,
  filters,
  viewType,
  offset,
}: {
  projectId: UUID;
  filters: ViewFilters;
  viewType: ViewType;
  offset: number;
}) {
  const window = viewType === "list" ? offset : "all";
  return useQuery({
    queryKey: qk.filteredTasks(projectId, filters, window),
    queryFn: () =>
      viewType === "list"
        ? listTasks(projectId, { filters, offset, limit: 50 })
        : listAllTasks(projectId, false, filters),
  });
}

function useViewMutation<TVariables>(
  projectId: UUID,
  mutationFn: (variables: TVariables) => Promise<unknown>,
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () =>
      client.invalidateQueries({ queryKey: qk.views(projectId) }),
  });
}

export function useCreateView(projectId: UUID) {
  return useViewMutation(
    projectId,
    (body: Pick<ProjectView, "name" | "view_type" | "filters" | "is_private">) =>
      createView(projectId, body),
  );
}

export function useUpdateView(projectId: UUID) {
  return useViewMutation(
    projectId,
    ({
      id,
      changes,
    }: {
      id: UUID;
      changes: Partial<
        Pick<ProjectView, "name" | "view_type" | "filters" | "position">
      >;
    }) => updateView(projectId, id, changes),
  );
}

export function useDeleteView(projectId: UUID) {
  return useViewMutation(projectId, (id: UUID) => deleteView(projectId, id));
}
