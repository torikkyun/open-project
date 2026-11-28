import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import type { User } from "@/api/types/users";
import type { UUID } from "@/api/types/common";
import { listAllTasks } from "@/api/endpoints/tasks";
import { listMembers } from "@/api/endpoints/members";
import { listStatuses } from "@/api/endpoints/statuses";
import {
  memberQueryKey,
  statusQueryKey,
  taskQueryKey,
} from "../constants/task";

export function useProjectTaskData(projectId: UUID) {
  const tasksQuery = useQuery({
    queryKey: taskQueryKey(projectId),
    queryFn: () => listAllTasks(projectId),
  });
  const membersQuery = useQuery({
    queryKey: memberQueryKey(projectId),
    queryFn: () => listMembers(projectId),
  });
  const statusesQuery = useQuery({
    queryKey: statusQueryKey(projectId),
    queryFn: () => listStatuses(projectId),
  });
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
