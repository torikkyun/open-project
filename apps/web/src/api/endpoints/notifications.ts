import { request } from "../client";
import type { UUID } from "../types/common";
import type { Notification } from "../types/notifications";

export const listNotifications = (offset = 0, unreadOnly = false) => {
  const query = new URLSearchParams({
    offset: String(offset),
    limit: "50",
    unread_only: String(unreadOnly),
  });
  return request<Notification[]>(`/notifications?${query}`);
};

export const unreadNotificationCount = () =>
  request<{ count: number }>("/notifications/unread-count");

export const markNotificationRead = (notificationId: UUID) =>
  request<void>(`/notifications/${encodeURIComponent(notificationId)}/read`, {
    method: "POST",
  });

export const markAllNotificationsRead = () =>
  request<void>("/notifications/read-all", { method: "POST" });
