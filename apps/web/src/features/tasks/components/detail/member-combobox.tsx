import { useMemo } from "react";

import type { User } from "@/api/types/users";
import { UserAvatar } from "@/components/common/user-avatar";
import {
  SelectField,
  type SelectOption,
} from "@/components/common/select-field";

export function MemberCombobox({
  label,
  value,
  members,
  clearable,
  onChange,
  size = "default",
  variant = "default",
}: {
  label: string;
  value: string;
  members: User[];
  clearable?: boolean;
  onChange: (memberId: string) => void;
  size?: "default" | "sm";
  variant?: "default" | "ghost";
}) {
  const options = useMemo<SelectOption[]>(
    () =>
      members.map((member) => ({
        value: member.id,
        label: member.full_name,
        icon: <UserAvatar user={member} />,
      })),
    [members],
  );

  return (
    <SelectField
      options={options}
      value={value || null}
      onValueChange={(memberId) => onChange(memberId ?? "")}
      label={label}
      placeholder={clearable ? "Chưa phân công" : "Chọn người báo cáo"}
      searchable
      searchLabel="Tìm thành viên"
      clearable={clearable}
      clearLabel="Bỏ phân công"
      size={size}
      variant={variant}
      className="w-full"
    />
  );
}
