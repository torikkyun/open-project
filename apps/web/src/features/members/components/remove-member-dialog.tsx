import { Trash2 } from "lucide-react";

import type { User } from "@/api/types/users";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function RemoveMemberDialog({
  open,
  onOpenChange,
  member,
  openTasks,
  pending,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  member: User | null;
  openTasks: number | null;
  pending: boolean;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            Xoá {member?.full_name ?? "thành viên"} khỏi dự án?
          </DialogTitle>
          <DialogDescription>
            {member?.full_name ?? "Người này"} sẽ mất quyền truy cập dự án.
            {openTasks
              ? ` ${openTasks} công việc đang mở của họ sẽ được bỏ người thực hiện.`
              : ""}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Giữ lại
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={pending}
            onClick={onConfirm}
          >
            <Trash2 aria-hidden="true" />
            {pending ? "Đang xoá…" : "Xoá khỏi dự án"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
