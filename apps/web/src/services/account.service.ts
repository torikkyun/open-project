import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createApiToken,
  deleteApiToken,
  listApiTokens,
} from "@/api/endpoints/api-tokens";
import { updateAvatar, updateProfile } from "@/api/endpoints/users";
import type { UUID } from "@/api/types/common";
import type { ApiToken, User } from "@/api/types/users";
import { qk } from "./query-keys";

export function useUpdateProfile() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      fullName,
      file,
    }: {
      fullName?: string;
      file?: File;
    }) => updateProfile(fullName, file),
    onSuccess: (user) => {
      client.setQueryData<User | null>(qk.currentUser, user);
    },
  });
}

export function useUpdateAvatar() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => updateAvatar(file),
    onSuccess: (user) => {
      client.setQueryData<User | null>(qk.currentUser, user);
    },
  });
}

export function useApiTokens() {
  return useQuery({
    queryKey: qk.apiTokens,
    queryFn: listApiTokens,
  });
}

export function useCreateApiToken() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => createApiToken({ name }),
    onSuccess: (created) => {
      client.setQueryData<ApiToken[]>(qk.apiTokens, (tokens) => [
        ...(tokens ?? []),
        created.item,
      ]);
      void client.invalidateQueries({ queryKey: qk.apiTokens });
    },
  });
}

export function useDeleteApiToken() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (tokenId: UUID) => deleteApiToken(tokenId),
    onSuccess: () =>
      client.invalidateQueries({ queryKey: qk.apiTokens }),
  });
}
