import { Pencil, Trash2, UserRoundCheck, UserRoundX } from "lucide-react";

import type { User } from "@/api/types/users";
import { UserAvatar } from "@/components/common/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TableCell, TableRow } from "@/components/ui/table";

export function UserRow({
  account,
  currentUserId,
  savingAccount,
  updatePending,
  deletePending,
  canRemoveAdmin,
  onEdit,
  onToggleActive,
  onDelete,
}: {
  account: User;
  currentUserId: string;
  savingAccount: boolean;
  updatePending: boolean;
  deletePending: boolean;
  canRemoveAdmin: boolean;
  onEdit: () => void;
  onToggleActive: () => void;
  onDelete: () => void;
}) {
  const isSelf = account.id === currentUserId;
  return (
    <TableRow>
      <TableCell>
        <div className="flex min-w-48 items-center gap-2">
          <UserAvatar user={account} />
          <div className="flex min-w-0 flex-col gap-1">
            <span className="font-medium">{account.full_name}</span>
            <span className="text-muted-foreground">{account.email}</span>
          </div>
        </div>
      </TableCell>
      <TableCell>
        <Badge variant="outline">
          {account.role === "admin" ? "Quản trị viên" : "Nhân viên"}
        </Badge>
      </TableCell>
      <TableCell>
        <Badge
          variant={account.is_active ? "secondary" : "outline"}
          className="text-muted-foreground"
        >
          {account.is_active ? "Đang hoạt động" : "Đã khóa"}
        </Badge>
      </TableCell>
      <TableCell>
        <div className="flex justify-end gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Sửa ${account.full_name}`}
            title="Sửa tài khoản"
            disabled={savingAccount}
            onClick={onEdit}
          >
            <Pencil aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={
              account.is_active
                ? `Khóa ${account.full_name}`
                : `Mở khóa ${account.full_name}`
            }
            title={
              account.is_active ? "Khóa tài khoản" : "Mở khóa tài khoản"
            }
            disabled={updatePending || isSelf || !canRemoveAdmin}
            onClick={onToggleActive}
          >
            {account.is_active ? (
              <UserRoundX aria-hidden="true" />
            ) : (
              <UserRoundCheck aria-hidden="true" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Xóa ${account.full_name}`}
            title="Xóa tài khoản"
            disabled={deletePending || isSelf || !canRemoveAdmin}
            onClick={onDelete}
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}
