import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { createProject, listProjects, updateProject } from "@/api/endpoints/projects";
import type { Project, ProjectCreate, ProjectUpdate } from "@/api/types/projects";
import type { UUID } from "@/api/types/common";
import { qk } from "./query-keys";

export function useProjects(enabled = true) {
  return useQuery({ queryKey: qk.projects, queryFn: listProjects, enabled });
}

export function useCreateProject() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: ProjectCreate) => createProject(body),
    onSuccess: (project) => {
      client.setQueryData<Project[]>(qk.projects, (projects) => [
        project,
        ...(projects ?? []),
      ]);
    },
  });
}

export function useUpdateProject() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      projectId,
      changes,
    }: {
      projectId: UUID;
      changes: ProjectUpdate;
    }) => updateProject(projectId, changes),
    onSuccess: (updated) => {
      client.setQueryData<Project[]>(qk.projects, (projects) =>
        projects?.map((project) =>
          project.id === updated.id ? updated : project,
        ),
      );
    },
  });
}
