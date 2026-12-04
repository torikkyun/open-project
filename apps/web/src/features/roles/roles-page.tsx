import { useState } from "react"
import { ShieldCheckIcon } from "lucide-react"

import { PageHeader } from "@/components/page-header"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { RoleDialog } from "@/features/roles/components/role-dialog"
import { useRoles, type RoleDraft } from "@/features/roles/hooks/use-roles"
import type { Role } from "@/api/types"

export function RolesPage() {
  const { roles, error, save, remove } = useRoles()
  const [draft, setDraft] = useState<RoleDraft | null>(null)
  const [deleting, setDeleting] = useState<Role | null>(null)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Phân quyền dự án" description="Role mẫu dùng chung cho mọi dự án.">
        <Button onClick={() => setDraft({ key: "", name: "", description: "", permissions: "" })}>Tạo role</Button>
      </PageHeader>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Danh sách role</CardTitle>
          <CardDescription>Role hệ thống không xóa được.</CardDescription>
        </CardHeader>
        <CardContent>
          {roles.loading ? (
            <Skeleton className="h-40 w-full" />
          ) : roles.data && roles.data.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Key</TableHead>
                  <TableHead>Tên</TableHead>
                  <TableHead>Quyền</TableHead>
                  <TableHead>Loại</TableHead>
                  <TableHead className="text-right">Hành động</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {roles.data.map((role) => (
                  <TableRow key={role.id}>
                    <TableCell className="font-mono text-xs">{role.key}</TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">{role.name}</span>
                        <span className="text-xs text-muted-foreground">{role.description}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex max-w-md flex-wrap gap-1">
                        {role.permissions.length === 0 && <span className="text-muted-foreground">—</span>}
                        {role.permissions.map((permission) => (
                          <Badge key={permission} variant="secondary" className="font-mono">
                            {permission}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      {role.is_system ? <Badge variant="outline">Hệ thống</Badge> : <Badge>Tự tạo</Badge>}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setDraft({
                              id: role.id,
                              key: role.key,
                              name: role.name,
                              description: role.description,
                              permissions: role.permissions.join(", "),
                            })
                          }
                        >
                          Sửa
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          disabled={role.is_system}
                          onClick={() => setDeleting(role)}
                        >
                          Xóa
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : roles.data ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <ShieldCheckIcon />
                </EmptyMedia>
                <EmptyTitle>Chưa có role</EmptyTitle>
                <EmptyDescription>Tạo role mẫu để gán cho thành viên dự án.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : null}
        </CardContent>
      </Card>

      <RoleDialog
        draft={draft}
        onChange={setDraft}
        onClose={() => setDraft(null)}
        onSave={async (next) => {
          const ok = await save(next)
          if (ok) setDraft(null)
        }}
      />

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xoá role?</AlertDialogTitle>
            <AlertDialogDescription>
              Role “{deleting?.name}” sẽ bị xoá khỏi mọi thành viên đang dùng. Không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Huỷ</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (deleting) remove(deleting)
                setDeleting(null)
              }}
            >
              Xoá
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
