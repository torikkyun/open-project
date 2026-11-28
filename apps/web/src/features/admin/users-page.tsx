import { useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Plus, RotateCw } from "lucide-react";

import type { User, UserCreate, UserUpdate } from "@/api/types/users";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuth } from "@/context/auth-provider";
import { useDeferredSearch } from "@/hooks/use-deferred-search";
import {
  useCreateUser,
  useDeleteUser,
  useUpdateUser,
  useUsers,
} from "@/services/users.service";
import { DeleteUserDialog } from "./components/delete-user-dialog";
import { UserFilters } from "./components/user-filters";
import {
  UserFormDialog,
  type AccountDialog,
} from "./components/user-form-dialog";
import { UserRow } from "./components/user-row";

export function UsersPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [accountDialog, setAccountDialog] = useState<AccountDialog>(null);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [copied, setCopied] = useState(false);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const usersQuery = useUsers(user?.role === "admin");
  const createUserMutation = useCreateUser();
  const updateUserMutation = useUpdateUser();
  const deleteUserMutation = useDeleteUser();

  useEffect(() => {
    if (user && user.role !== "admin") {
      void navigate({ to: "/", replace: true });
    }
  }, [navigate, user]);

  const accounts = usersQuery.data ?? [];
  const normalizedSearch = useDeferredSearch(search);
  const filteredAccounts = useMemo(
    () =>
      accounts.filter(
        (account) =>
          (!normalizedSearch ||
            account.full_name.toLocaleLowerCase().includes(normalizedSearch) ||
            account.email.toLocaleLowerCase().includes(normalizedSearch)) &&
          (roleFilter === "all" || account.role === roleFilter) &&
          (statusFilter === "all" ||
            (statusFilter === "active"
              ? account.is_active
              : !account.is_active)),
      ),
    [accounts, normalizedSearch, roleFilter, statusFilter],
  );

  if (user?.role !== "admin") return null;

  const activeAdminCount = accounts.filter(
    (account) => account.role === "admin" && account.is_active,
  ).length;
  const canRemoveAdmin = (account: User) =>
    account.role !== "admin" || !account.is_active || activeAdminCount > 1;
  const mutationError = updateUserMutation.error ?? createUserMutation.error;
  const savingAccount =
    createUserMutation.isPending || updateUserMutation.isPending;
  const invite = createUserMutation.data;

  function openCreateDialog() {
    createUserMutation.reset();
    updateUserMutation.reset();
    setCopied(false);
    setAccountDialog({ type: "create" });
  }

  function openEditDialog(account: User) {
    createUserMutation.reset();
    updateUserMutation.reset();
    setAccountDialog({ type: "edit", account });
  }

  function submitAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!accountDialog) return;
    const form = new FormData(event.currentTarget);
    if (accountDialog.type === "create") {
      const account: UserCreate = {
        email: String(form.get("email")),
        full_name: String(form.get("full_name")),
      };
      createUserMutation.mutate(account);
      return;
    }

    const changes: UserUpdate = {
      full_name: String(form.get("full_name")),
      role: String(form.get("role")) as User["role"],
    };
    updateUserMutation.mutate(
      { id: accountDialog.account.id, changes },
      {
        onSuccess: (updated) => {
          if (updated.id === user?.id) login(updated);
          setAccountDialog(null);
        },
      },
    );
  }

  function toggleActive(account: User) {
    updateUserMutation.mutate(
      {
        id: account.id,
        changes: { is_active: !account.is_active },
      },
      {
        onSuccess: (updated) => {
          if (updated.id === user?.id) login(updated);
        },
      },
    );
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    deleteUserMutation.mutate(deleteTarget.id, {
      onSuccess: () => setDeleteTarget(null),
    });
  }

  return (
    <main className="flex h-svh min-h-0 flex-col gap-2 overflow-hidden bg-muted/20 p-4 pt-14 sm:p-6 md:pt-6">
      <header className="flex shrink-0 flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold">Quản lý tài khoản</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Xem, tạo và quản lý quyền truy cập của thành viên.
          </p>
        </div>
        <Button onClick={openCreateDialog}>
          <Plus data-icon="inline-start" />
          Tạo tài khoản
        </Button>
      </header>

      <section className="flex min-h-0 min-w-0 max-w-full flex-1 flex-col gap-2 overflow-hidden rounded-lg border bg-background p-2">
        <UserFilters
          search={search}
          onSearchChange={setSearch}
          roleFilter={roleFilter}
          onRoleChange={setRoleFilter}
          statusFilter={statusFilter}
          onStatusChange={setStatusFilter}
        />

        {mutationError && !accountDialog && !deleteTarget && (
          <Alert variant="destructive">
            <AlertDescription>{mutationError.message}</AlertDescription>
          </Alert>
        )}
        {usersQuery.error && (
          <Alert variant="destructive">
            <AlertDescription>{usersQuery.error.message}</AlertDescription>
          </Alert>
        )}

        <Table
          containerClassName="min-h-0 min-w-0 max-w-full flex-1 overflow-auto"
          className="min-w-[720px]"
        >
          <TableHeader>
            <TableRow>
              <TableHead className="sticky top-0 z-10 bg-background">
                Tài khoản
              </TableHead>
              <TableHead className="sticky top-0 z-10 bg-background">
                Vai trò
              </TableHead>
              <TableHead className="sticky top-0 z-10 bg-background">
                Trạng thái
              </TableHead>
              <TableHead className="sticky top-0 z-10 bg-background text-right">
                Thao tác
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {usersQuery.isPending ? (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="h-16 text-center text-muted-foreground"
                >
                  Đang tải tài khoản...
                </TableCell>
              </TableRow>
            ) : filteredAccounts.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="h-16 text-center text-muted-foreground"
                >
                  {accounts.length
                    ? "Không tìm thấy tài khoản phù hợp."
                    : "Chưa có tài khoản nào."}
                </TableCell>
              </TableRow>
            ) : (
              filteredAccounts.map((account) => (
                <UserRow
                  key={account.id}
                  account={account}
                  currentUserId={user.id}
                  savingAccount={savingAccount}
                  updatePending={updateUserMutation.isPending}
                  deletePending={deleteUserMutation.isPending}
                  canRemoveAdmin={canRemoveAdmin(account)}
                  onEdit={() => openEditDialog(account)}
                  onToggleActive={() => toggleActive(account)}
                  onDelete={() => {
                    deleteUserMutation.reset();
                    setDeleteTarget(account);
                  }}
                />
              ))
            )}
          </TableBody>
        </Table>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-sm text-muted-foreground">
          <span>
            {filteredAccounts.length} / {accounts.length} tài khoản ·{" "}
            {activeAdminCount} quản trị viên đang hoạt động
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Tải lại tài khoản"
            onClick={() => void usersQuery.refetch()}
          >
            <RotateCw />
          </Button>
        </div>
      </section>

      <UserFormDialog
        accountDialog={accountDialog}
        invite={invite}
        copied={copied}
        saving={savingAccount}
        error={mutationError}
        canRemoveAdmin={canRemoveAdmin}
        onSubmit={submitAccount}
        onClose={() => setAccountDialog(null)}
        onCopy={() => {
          if (!invite) return;
          void navigator.clipboard.writeText(invite.reset_url);
          setCopied(true);
        }}
      />
      <DeleteUserDialog
        target={deleteTarget}
        pending={deleteUserMutation.isPending}
        error={deleteUserMutation.error}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </main>
  );
}
