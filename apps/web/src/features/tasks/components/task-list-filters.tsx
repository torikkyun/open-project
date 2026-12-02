import type { ProjectStatus } from "@/api/types/projects";
import type { User } from "@/api/types/users";
import { Input } from "@/components/ui/input";
import { UserAvatar } from "@/components/common/user-avatar";
import { TaskStatusIcon } from "@/components/common/task-status-icon";
import {
  SelectField,
  type SelectOption,
} from "@/components/common/select-field";

export function TaskListFilters({
  search,
  setSearch,
  assigneeFilter,
  setAssigneeFilter,
  statusFilter,
  setStatusFilter,
  members,
  statuses,
  showStatusFilter = true,
}: {
  search: string;
  setSearch: (v: string) => void;
  assigneeFilter: string;
  setAssigneeFilter: (v: string) => void;
  statusFilter: string;
  setStatusFilter: (v: string) => void;
  members: User[];
  statuses: ProjectStatus[];
  showStatusFilter?: boolean;
}) {
  const assigneeOptions: SelectOption[] = [
    { value: "all", label: "Tất cả người thực hiện" },
    { value: "unassigned", label: "Chưa phân công" },
    ...members.map((member) => ({
      value: member.id,
      label: member.full_name,
      icon: <UserAvatar user={member} />,
    })),
  ];
  const statusOptions: SelectOption[] = [
    { value: "all", label: "Tất cả trạng thái" },
    ...statuses.map((status) => ({
      value: status.id,
      label: status.name,
      icon: <TaskStatusIcon status={status} />,
    })),
  ];

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Input
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Tìm công việc"
        aria-label="Tìm công việc"
        className="h-7 min-w-44 flex-1 border-transparent bg-transparent px-2 text-sm hover:border-input focus-visible:border-ring sm:max-w-xs"
      />
      <SelectField
        options={assigneeOptions}
        value={assigneeFilter}
        onValueChange={(next) => setAssigneeFilter(next ?? "all")}
        label="Lọc theo người thực hiện"
        searchable
        searchLabel="Tìm người thực hiện"
        size="sm"
        variant="ghost"
        className="w-auto"
      />
      {showStatusFilter && <SelectField
        options={statusOptions}
        value={statusFilter}
        onValueChange={(next) => setStatusFilter(next ?? "all")}
        label="Lọc theo trạng thái"
        size="sm"
        variant="ghost"
        className="w-auto"
      />}
    </div>
  );
}
