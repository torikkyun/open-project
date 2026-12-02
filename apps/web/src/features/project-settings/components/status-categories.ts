import type { ProjectStatus } from "@/api/types/projects";

export const categories: { value: ProjectStatus["category"]; label: string }[] =
  [
    { value: "backlog", label: "Chưa lên kế hoạch" },
    { value: "unstarted", label: "Chưa bắt đầu" },
    { value: "started", label: "Đang thực hiện" },
    { value: "completed", label: "Hoàn thành" },
    { value: "canceled", label: "Đã hủy" },
  ];
