import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  addMember,
  listMemberCandidates,
  listMembers,
  removeMember,
} from "@/api/endpoints/members";
import type { UUID } from "@/api/types/common";
import { qk } from "./query-keys";

export function useProjectMembers(projectId: UUID) {
  return useQuery({
    queryKey: qk.members(projectId),
    queryFn: () => listMembers(projectId),
  });
}

export function useMemberCandidates(projectId: UUID, enabled = true) {
  return useQuery({
    queryKey: qk.memberCandidates(projectId),
    queryFn: () => listMemberCandidates(projectId),
    enabled,
  });
}

function useMemberMutation(
  projectId: UUID,
  mutationFn: (userId: UUID) => Promise<unknown>,
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: qk.members(projectId) }),
        client.invalidateQueries({ queryKey: qk.memberCandidates(projectId) }),
      ]),
  });
}

export function useAddMember(projectId: UUID) {
  return useMemberMutation(projectId, (userId) => addMember(projectId, userId));
}

export function useRemoveMember(projectId: UUID) {
  return useMemberMutation(projectId, (userId) =>
    removeMember(projectId, userId),
  );
}
