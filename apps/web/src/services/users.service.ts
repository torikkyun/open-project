import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createUser,
  deleteUser,
  listUsers,
  updateUser,
} from "@/api/endpoints/users";
import type { UUID } from "@/api/types/common";
import type { User, UserCreate, UserUpdate } from "@/api/types/users";
import { qk } from "./query-keys";

const byEmail = (accounts: User[]) =>
  [...accounts].sort((left, right) => left.email.localeCompare(right.email));

export function useUsers(enabled: boolean) {
  return useQuery({
    queryKey: qk.users,
    queryFn: listUsers,
    enabled,
  });
}

export function useCreateUser() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: UserCreate) => createUser(body),
    onSuccess: (invite) => {
      client.setQueryData<User[]>(qk.users, (accounts) =>
        byEmail([...(accounts ?? []), invite.user]),
      );
      void client.invalidateQueries({ queryKey: qk.users });
    },
  });
}

export function useUpdateUser() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, changes }: { id: UUID; changes: UserUpdate }) =>
      updateUser(id, changes),
    onSuccess: (updated) => {
      client.setQueryData<User[]>(qk.users, (accounts) =>
        accounts
          ? byEmail(
              accounts.map((account) =>
                account.id === updated.id ? updated : account,
              ),
            )
          : accounts,
      );
      void client.invalidateQueries({ queryKey: qk.users });
    },
  });
}

export function useDeleteUser() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (userId: UUID) => deleteUser(userId),
    onSuccess: (_result, deletedId) => {
      client.setQueryData<User[]>(qk.users, (accounts) =>
        accounts?.filter((account) => account.id !== deletedId),
      );
      void client.invalidateQueries({ queryKey: qk.users });
    },
  });
}
