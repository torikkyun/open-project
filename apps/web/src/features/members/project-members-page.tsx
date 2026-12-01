import { useState } from "react";
import { Trash2 } from "lucide-react";

import type { Project } from "@/api/types/projects";
import type { UUID } from "@/api/types/common";
import { useAuth } from "@/context/auth-provider";
import { UserAvatar } from "@/components/common/user-avatar";
import { Button } from "@/components/ui/button";
import {
  SelectField,
  type SelectOption,
} from "@/components/common/select-field";
import {
  useAddMember,
  useMemberCandidates,
  useProjectMembers,
  useRemoveMember,
} from "@/services/members.service";

export function ProjectMembers({ project }: { project: Project }) {
  const { user } = useAuth();
  const [selected, setSelected] = useState<UUID | null>(null);
  const isOwner = user?.id === project.owner_id;

  const membersQuery = useProjectMembers(project.id);
  const candidatesQuery = useMemberCandidates(project.id, isOwner);
  const members = membersQuery.data ?? [];
  const candidates = candidatesQuery.data ?? [];

  function resetSelection() {
    setSelected(null);
  }

  const addMutation = useAddMember(project.id);
  const removeMutation = useRemoveMember(project.id);
  const error =
    membersQuery.error ??
    addMutation.error ??
    removeMutation.error ??
    candidatesQuery.error;
  const candidateOptions: SelectOption[] = candidates.map((candidate) => ({
    value: candidate.id,
    label: `${candidate.full_name} · ${candidate.email}`,
    icon: <UserAvatar user={candidate} />,
  }));

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-auto rounded-lg border bg-background p-3">
      {isOwner ? (
        <SelectField
          options={candidateOptions}
          value={selected}
          onValueChange={(id) => {
            setSelected(id);
            if (id)
              addMutation.mutate(id, { onSuccess: resetSelection });
          }}
          label="Thêm thành viên vào dự án"
          placeholder="Thêm thành viên theo tên hoặc email"
          searchable
          searchLabel="Tìm thành viên"
          emptyLabel="Không còn tài khoản nào để thêm."
          disabled={addMutation.isPending}
          className="w-full sm:max-w-sm"
        />
      ) : (
        <p className="text-sm text-muted-foreground">
          Chỉ chủ sở hữu dự án mới thêm được thành viên.
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error.message}
        </p>
      )}

      {membersQuery.isPending ? (
        <p className="text-sm text-muted-foreground">Đang tải thành viên...</p>
      ) : members.length ? (
        <ul className="flex flex-col divide-y">
          {members.map((member) => (
            <li
              key={member.id}
              className="flex min-w-0 items-center gap-3 py-2 first:pt-0"
            >
              <UserAvatar user={member} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium">
                  {member.full_name}
                </span>
                <span className="truncate text-sm text-muted-foreground">
                  {member.email}
                </span>
              </span>
              {member.id === project.owner_id ? (
                <span className="shrink-0 text-sm text-muted-foreground">
                  Chủ sở hữu
                </span>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="shrink-0"
                  aria-label={`Xóa ${member.full_name} khỏi dự án`}
                  title="Xóa khỏi dự án"
                  disabled={!isOwner || removeMutation.isPending}
                  onClick={() =>
                removeMutation.mutate(member.id, { onSuccess: resetSelection })
              }
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          Chưa có thành viên nào.
        </p>
      )}
    </section>
  );
}
