import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  unreadNotificationCount,
} from "@/api/endpoints/notifications";
import type { UUID } from "@/api/types/common";
import { invalidateNotifications } from "./invalidation";
import { qk } from "./query-keys";

export function useNotifications(
  userId: UUID | undefined,
  offset: number,
  unreadOnly: boolean,
) {
  return useQuery({
    queryKey: qk.notificationPage(userId, offset, unreadOnly),
    queryFn: () => listNotifications(offset, unreadOnly),
    enabled: !!userId,
  });
}

export function useUnreadNotificationCount(userId: UUID | undefined) {
  return useQuery({
    queryKey: qk.notificationCount(userId),
    queryFn: unreadNotificationCount,
    enabled: !!userId,
    refetchInterval: 30_000,
  });
}

export function useMarkNotificationsRead(userId: UUID | undefined) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (notificationId: UUID | null) =>
      notificationId
        ? markNotificationRead(notificationId)
        : markAllNotificationsRead(),
    onSuccess: () => invalidateNotifications(client, userId),
  });
}
