import type { FormEvent } from "react";

import type { User, UserInvite } from "@/api/types/users";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";

export type AccountDialog =
  | { type: "create" }
  | { type: "edit"; account: User }
  | null;

export function UserFormDialog({
  accountDialog,
  invite,
  copied,
  saving,
  error,
  canRemoveAdmin,
  onSubmit,
  onClose,
  onCopy,
}: {
  accountDialog: AccountDialog;
  invite: UserInvite | null | undefined;
  copied: boolean;
  saving: boolean;
  error: Error | null | undefined;
  canRemoveAdmin: (account: User) => boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
  onCopy: () => void;
}) {
  return (
    <Dialog
      open={accountDialog !== null}
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {accountDialog?.type === "create" ? "Tạo tài khoản" : "Sửa tài khoản"}
          </DialogTitle>
          <DialogDescription>
            {invite
              ? "Sao chép liên kết đặt lại mật khẩu để gửi cho thành viên."
              : accountDialog?.type === "create"
                ? "Nhập email và họ tên; hệ thống tự sinh mật khẩu và gửi liên kết đặt lại."
                : "Cập nhật thông tin và vai trò tài khoản."}
          </DialogDescription>
        </DialogHeader>
        {invite ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm">
              Đã tạo tài khoản{" "}
              <span className="font-medium">{invite.user.full_name}</span>. Hệ
              thống đã sinh mật khẩu và gửi liên kết đặt lại mật khẩu tới{" "}
              {invite.user.email}.
            </p>
            <Field>
              <FieldLabel htmlFor="account-reset-link">
                Liên kết đặt lại mật khẩu
              </FieldLabel>
              <InputGroup>
                <InputGroupInput
                  id="account-reset-link"
                  readOnly
                  value={invite.reset_url}
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton type="button" onClick={onCopy}>
                    {copied ? "Đã sao chép" : "Sao chép"}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
              <FieldDescription>
                Liên kết chỉ dùng được một lần. Gửi cho thành viên nếu email
                không tới.
              </FieldDescription>
            </Field>
            <DialogFooter>
              <Button type="button" onClick={onClose}>
                Đóng
              </Button>
            </DialogFooter>
          </div>
        ) : accountDialog ? (
          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error.message}
              </p>
            )}
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="account-name">Họ và tên</FieldLabel>
                <Input
                  id="account-name"
                  name="full_name"
                  defaultValue={
                    accountDialog.type === "edit"
                      ? accountDialog.account.full_name
                      : ""
                  }
                  required
                  maxLength={160}
                />
              </Field>
              {accountDialog.type === "create" ? (
                <Field>
                  <FieldLabel htmlFor="account-email">Email</FieldLabel>
                  <Input
                    id="account-email"
                    name="email"
                    type="email"
                    required
                    maxLength={320}
                  />
                  <FieldDescription>
                    Mật khẩu do hệ thống sinh và gửi qua email đặt lại.
                  </FieldDescription>
                </Field>
              ) : (
                <>
                  <Field>
                    <FieldLabel htmlFor="account-email">Email</FieldLabel>
                    <Input
                      id="account-email"
                      readOnly
                      value={accountDialog.account.email}
                    />
                    <FieldDescription>
                      Tạm thời chưa đổi được email.
                    </FieldDescription>
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="account-role">Vai trò</FieldLabel>
                    <NativeSelect
                      id="account-role"
                      name="role"
                      defaultValue={accountDialog.account.role}
                    >
                      <NativeSelectOption value="admin">
                        Quản trị viên
                      </NativeSelectOption>
                      <NativeSelectOption
                        value="employee"
                        disabled={
                          !canRemoveAdmin(accountDialog.account) &&
                          accountDialog.account.role === "admin"
                        }
                      >
                        Nhân viên
                      </NativeSelectOption>
                    </NativeSelect>
                  </Field>
                </>
              )}
            </FieldGroup>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={onClose}
              >
                Hủy
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Đang lưu..." : "Lưu"}
              </Button>
            </DialogFooter>
          </form>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
