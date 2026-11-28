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

export function DeleteUserDialog({
  target,
  pending,
  error,
  onClose,
  onConfirm,
}: {
  target: User | null;
  pending: boolean;
  error: Error | null | undefined;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog
      open={target !== null}
      onOpenChange={(open) => {
        if (!open && !pending) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Xóa tài khoản?</DialogTitle>
          <DialogDescription>
            Xóa {target?.full_name} không thể hoàn tác. Tài khoản có dữ liệu dự
            án hoặc công việc không thể bị xóa.
          </DialogDescription>
        </DialogHeader>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error.message}
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" disabled={pending} onClick={onClose}>
            Hủy
          </Button>
          <Button
            variant="destructive"
            disabled={!target || pending}
            onClick={onConfirm}
          >
            {pending ? "Đang xóa..." : "Xóa tài khoản"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
