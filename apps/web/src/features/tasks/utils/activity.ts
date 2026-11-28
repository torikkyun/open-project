import type { Comment, TaskFeedItem } from "@/api/types/tasks";

export const eventLabels: Record<string, string> = {
  created: "đã tạo công việc",
  title_changed: "đã sửa tiêu đề",
  description_changed: "đã sửa mô tả",
  status_changed: "đã đổi trạng thái",
  assignee_changed: "đã đổi người thực hiện",
  reporter_changed: "đã đổi người báo cáo",
  priority_changed: "đã đổi mức ưu tiên",
  schedule_changed: "đã đổi lịch",
  labels_changed: "đã đổi nhãn",
  link_added: "đã thêm liên kết",
  link_removed: "đã xóa liên kết",
  checklist_added: "đã thêm checklist",
  checklist_item_done: "đã cập nhật checklist",
  archived: "đã lưu trữ công việc",
  unarchived: "đã khôi phục công việc",
};

export function activityEntries(comments: Comment[], feed: TaskFeedItem[]) {
  const entries = [
    ...comments.map((comment) => ({
      type: "comment" as const,
      id: comment.id,
      createdAt: comment.created_at,
      comment,
    })),
    ...feed.flatMap((item) =>
      item.type === "event" && item.event
        ? [
            {
              type: "event" as const,
              id: item.id,
              createdAt: item.created_at,
              event: item.event,
            },
          ]
        : [],
    ),
  ];
  return entries.sort(
    (a, b) =>
      Date.parse(a.createdAt) - Date.parse(b.createdAt) ||
      a.id.localeCompare(b.id),
  );
}
