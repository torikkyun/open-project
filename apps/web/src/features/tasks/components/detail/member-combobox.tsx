import { useMemo } from "react";

import type { UUID } from "@/api/types/common";
import type { User } from "@/api/types/users";
import { UserAvatar } from "@/components/common/user-avatar";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import { InputGroupAddon } from "@/components/ui/input-group";

export function MemberCombobox({
  label,
  value,
  members,
  membersById,
  clearable,
  onChange,
}: {
  label: string;
  value: string;
  members: User[];
  membersById: Map<UUID, User>;
  clearable?: boolean;
  onChange: (memberId: string) => void;
}) {
  const memberIds = useMemo(
    () => members.map((member) => member.id),
    [members],
  );

  return (
    <Combobox
      items={clearable ? ["", ...memberIds] : memberIds}
      value={value}
      itemToStringLabel={(id) =>
        membersById.get(id)?.full_name ?? (clearable ? "Chưa phân công" : "")
      }
      autoHighlight
      onValueChange={(memberId) => onChange(memberId ?? "")}
    >
      <ComboboxInput
        aria-label={label}
        placeholder={clearable ? "Chưa phân công" : "Chọn người báo cáo"}
        className="w-full min-w-0 sm:max-w-64"
        showClear={clearable}
      >
        <InputGroupAddon align="inline-start">
          <UserAvatar user={value ? membersById.get(value) : null} />
        </InputGroupAddon>
      </ComboboxInput>
      <ComboboxContent>
        <ComboboxEmpty>Không tìm thấy người phù hợp.</ComboboxEmpty>
        <ComboboxList>
          {clearable && <ComboboxItem value="">Chưa phân công</ComboboxItem>}
          {members.map((member) => (
            <ComboboxItem key={member.id} value={member.id}>
              <UserAvatar user={member} />
              {member.full_name}
            </ComboboxItem>
          ))}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
