import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";

export function UserFilters({
  search,
  onSearchChange,
  roleFilter,
  onRoleChange,
  statusFilter,
  onStatusChange,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  roleFilter: string;
  onRoleChange: (value: string) => void;
  statusFilter: string;
  onStatusChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder="Tìm theo tên hoặc email"
        aria-label="Tìm theo tên hoặc email"
        className="min-w-52 flex-1 sm:max-w-xs"
      />
      <NativeSelect
        value={roleFilter}
        onChange={(event) => onRoleChange(event.target.value)}
        aria-label="Lọc theo vai trò"
        className="min-w-36"
      >
        <NativeSelectOption value="all">Mọi vai trò</NativeSelectOption>
        <NativeSelectOption value="admin">Quản trị viên</NativeSelectOption>
        <NativeSelectOption value="employee">Nhân viên</NativeSelectOption>
      </NativeSelect>
      <NativeSelect
        value={statusFilter}
        onChange={(event) => onStatusChange(event.target.value)}
        aria-label="Lọc theo trạng thái"
        className="min-w-36"
      >
        <NativeSelectOption value="all">Mọi trạng thái</NativeSelectOption>
        <NativeSelectOption value="active">Đang hoạt động</NativeSelectOption>
        <NativeSelectOption value="inactive">Đã khóa</NativeSelectOption>
      </NativeSelect>
    </div>
  );
}
