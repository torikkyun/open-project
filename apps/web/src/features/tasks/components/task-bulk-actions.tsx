import { useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { UUID } from "@/api/types/common";
import type { Task, TaskUpdate } from "@/api/types/tasks";
import type { ProjectStatus } from "@/api/types/projects";
import type { User } from "@/api/types/users";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/common/select-field";
import { useBulkTasks } from "@/services/tasks.service";

export function TaskBulkActions({
  projectId, tasks, statuses, members, setSelection,
}: {
  projectId: UUID;
  tasks: Task[];
  statuses: ProjectStatus[];
  members: User[];
  setSelection: Dispatch<SetStateAction<Record<string, true>>>;
}) {
  const bulk = useBulkTasks(projectId);
  const [error, setError] = useState("");
  if (!tasks.length && !error) return null;

  async function run(changes?: TaskUpdate) {
    if (!tasks.length) return;
    if (!changes && !window.confirm(
      `Xóa ${tasks.length} công việc đã chọn? Công việc con (kể cả đang ẩn hoặc lưu trữ) và dữ liệu liên quan cũng sẽ bị xóa vĩnh viễn.`,
    )) return;
    setError("");
    const selected = new Set(tasks.map((task) => task.id));
    const targets = changes ? tasks : tasks.filter(
      (task) => !task.parent_task_id || !selected.has(task.parent_task_id),
    );
    try {
      const results = await bulk.mutateAsync({
        taskIds: targets.map((task) => task.id),
        changes,
      });
      const failed = results.filter(({ result }) => result.status === "rejected");
      const succeeded = new Set(results.filter(({ result }) => result.status === "fulfilled").map(({ id }) => id));
      setSelection((previous) => {
        const next = { ...previous };
        for (const task of tasks) {
          if (succeeded.has(task.id) || (!changes && task.parent_task_id && succeeded.has(task.parent_task_id))) {
            delete next[task.id];
          }
        }
        return next;
      });
      if (failed.length) {
        const first = failed[0].result;
        const message = first.status === "rejected" && first.reason instanceof Error
          ? first.reason.message : "Lỗi không xác định";
        setError(`${failed.length} công việc thất bại; các thay đổi thành công không thể hoàn tác. ${message}`);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Không thể hoàn tất thao tác.");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg bg-muted p-2 text-sm">
      <span>{tasks.length} công việc đã chọn</span>
      <SelectField
        label="Đổi trạng thái công việc đã chọn"
        placeholder="Đổi trạng thái"
        value={null}
        options={statuses.map((status) => ({ value: status.id, label: status.name }))}
        onValueChange={(id) => { if (id) void run({ status_id: id }); }}
        disabled={bulk.isPending}
        size="sm"
        className="w-44"
      />
      <SelectField
        label="Gán người thực hiện cho công việc đã chọn"
        placeholder="Gán người thực hiện"
        value={null}
        options={[{ value: "unassigned", label: "Bỏ phân công" }, ...members.map((member) => ({ value: member.id, label: member.full_name }))]}
        onValueChange={(id) => { if (id) void run({ assignee_id: id === "unassigned" ? null : id }); }}
        disabled={bulk.isPending}
        searchable
        size="sm"
        className="w-48"
      />
      <Button type="button" variant="destructive" size="sm" disabled={bulk.isPending || !tasks.length} onClick={() => void run()}>Xóa</Button>
      <Button type="button" variant="ghost" size="sm" disabled={bulk.isPending} onClick={() => { setSelection({}); setError(""); }}>Bỏ chọn</Button>
      {error && <p className="w-full text-destructive" role="alert">{error}</p>}
    </div>
  );
}
