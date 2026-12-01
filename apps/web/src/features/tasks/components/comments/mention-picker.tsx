import { cn } from "cn";
import type { User } from "@/api/types/users";
import { UserAvatar } from "@/components/common/user-avatar";

export function MentionPicker({
  id,
  label,
  members,
  activeIndex,
  emptyLabel,
  onPick,
}: {
  id: string;
  label: string;
  members: User[];
  activeIndex: number;
  emptyLabel: string;
  onPick: (member: User) => void;
}) {
  if (!members.length) {
    return (
      <div
        id={id}
        role="status"
        className="rounded-lg border bg-popover px-3 py-2 text-sm text-muted-foreground shadow-md"
      >
        {emptyLabel}
      </div>
    );
  }

  return (
    <div
      id={id}
      role="listbox"
      aria-label={label}
      className="max-h-56 overflow-y-auto overscroll-contain rounded-lg border bg-popover p-1 shadow-md"
    >
      {members.map((member, index) => (
        <div
          key={member.id}
          id={`${id}-option-${member.id}`}
          role="option"
          aria-label={member.full_name}
          aria-selected={index === activeIndex}
          tabIndex={-1}
          className={cn(
            "flex cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-sm",
            index === activeIndex
              ? "bg-accent text-accent-foreground"
              : "text-popover-foreground",
          )}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onPick(member)}
        >
          <UserAvatar user={member} />
          <span className="truncate">{member.full_name}</span>
        </div>
      ))}
    </div>
  );
}
