import type { ProjectStatus } from "@/api/types/projects";
import type { User } from "@/api/types/users";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";

export function TaskListFilters({
  search,
  setSearch,
  assigneeFilter,
  setAssigneeFilter,
  statusFilter,
  setStatusFilter,
  members,
  statuses,
}: {
  search: string;
  setSearch: (v: string) => void;
  assigneeFilter: string;
  setAssigneeFilter: (v: string) => void;
  statusFilter: string;
  setStatusFilter: (v: string) => void;
  members: User[];
  statuses: ProjectStatus[];
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Input
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Tìm công việc"
        aria-label="Tìm công việc"
        className="h-7 min-w-44 flex-1 border-transparent bg-transparent px-2 text-sm hover:border-input focus-visible:border-ring sm:max-w-xs"
      />
      <NativeSelect
        value={assigneeFilter}
        onChange={(event) => setAssigneeFilter(event.target.value)}
        aria-label="Lọc theo người thực hiện"
        size="sm"
        className="w-auto min-w-0 [&>select]:border-transparent [&>select]:bg-transparent [&>select]:pl-2 [&>select:hover]:border-input"
      >
        <NativeSelectOption value="all">
          Tất cả người thực hiện
        </NativeSelectOption>
        <NativeSelectOption value="unassigned">
          Chưa phân công
        </NativeSelectOption>
        {members.map((member) => (
          <NativeSelectOption key={member.id} value={member.id}>
            {member.full_name}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <NativeSelect
        value={statusFilter}
        onChange={(event) => setStatusFilter(event.target.value)}
        aria-label="Lọc theo trạng thái"
        size="sm"
        className="w-auto min-w-0 [&>select]:border-transparent [&>select]:bg-transparent [&>select]:pl-2 [&>select:hover]:border-input"
      >
        <NativeSelectOption value="all">Tất cả trạng thái</NativeSelectOption>
        {statuses.map((item) => (
          <NativeSelectOption key={item.id} value={item.id}>
            {item.name}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </div>
  );
}
