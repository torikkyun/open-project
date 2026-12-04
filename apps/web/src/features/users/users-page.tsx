import { useState } from "react"
import { UsersIcon } from "lucide-react"

import { PageHeader } from "@/components/page-header"
import { Alert, AlertDescription } from "@/components/ui/alert"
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
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { UserMembershipSheet } from "@/features/users/components/user-membership-sheet"
import { useUsers, type ActiveFilter } from "@/features/users/hooks/use-users"
import type { AppRole, UserRow } from "@/api/types"

const APP_ROLES: { value: AppRole; label: string }[] = [
  { value: "user", label: "User" },
  { value: "admin", label: "Admin" },
  { value: "superadmin", label: "Superadmin" },
]

const ROLE_FILTERS = [{ value: "all", label: "Mọi quyền" }, ...APP_ROLES]
const ACTIVE_FILTERS: { value: ActiveFilter; label: string }[] = [
  { value: "all", label: "Mọi trạng thái" },
  { value: "active", label: "Đang hoạt động" },
  { value: "locked", label: "Đã khóa" },
]

export function UsersPage() {
  const {
    users,
    query,
    setQuery,
    roleFilter,
    setRoleFilter,
    activeFilter,
    setActiveFilter,
    pendingId,
    error,
    patch,
  } = useUsers()
  const [editingUser, setEditingUser] = useState<UserRow | null>(null)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Người dùng" description="Xem, khóa và phân quyền tài khoản." />

      {(error || users.error) && (
        <Alert variant="destructive">
          <AlertDescription>{error ?? users.error}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Tài khoản</CardTitle>
          <CardDescription>Quyền app tách biệt với quyền trong dự án.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <Input
              placeholder="Tìm theo email hoặc tên"
              aria-label="Tìm người dùng"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="max-w-sm"
            />
            <Select
              items={ROLE_FILTERS}
              value={roleFilter}
              onValueChange={(value) => setRoleFilter((value ?? "all") as AppRole | "all")}
            >
              <SelectTrigger className="w-40" aria-label="Lọc theo quyền app">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {ROLE_FILTERS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <Select
              items={ACTIVE_FILTERS}
              value={activeFilter}
              onValueChange={(value) => setActiveFilter((value ?? "all") as ActiveFilter)}
            >
              <SelectTrigger className="w-44" aria-label="Lọc theo trạng thái">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {ACTIVE_FILTERS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          {users.loading ? (
            <Skeleton className="h-48 w-full" />
          ) : users.data && users.data.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead>Họ tên</TableHead>
                  <TableHead>Quyền app</TableHead>
                  <TableHead>Dự án</TableHead>
                  <TableHead>Ngày tạo</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead className="text-right">Hành động</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.data?.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.email}</TableCell>
                    <TableCell>{user.full_name || "—"}</TableCell>
                    <TableCell>
                      <Select
                        items={APP_ROLES}
                        value={user.app_role}
                        onValueChange={(value) => value && patch(user, { app_role: value as AppRole })}
                        disabled={pendingId === user.id}
                      >
                        <SelectTrigger
                          size="sm"
                          className="w-32"
                          aria-label={`Quyền app của ${user.email}`}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {APP_ROLES.map((item) => (
                              <SelectItem key={item.value} value={item.value}>
                                {item.label}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>{user.project_count}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(user.created_at).toLocaleDateString("vi-VN")}
                    </TableCell>
                    <TableCell>
                      {user.is_active ? <Badge variant="outline">Hoạt động</Badge> : <Badge variant="destructive">Đã khóa</Badge>}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={() => setEditingUser(user)}>
                          Phân quyền
                        </Button>
                        <Button
                          variant={user.is_active ? "destructive" : "secondary"}
                          size="sm"
                          disabled={pendingId === user.id}
                          onClick={() => patch(user, { is_active: !user.is_active })}
                        >
                          {user.is_active ? "Khóa" : "Mở khóa"}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : users.data ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <UsersIcon />
                </EmptyMedia>
                <EmptyTitle>Không tìm thấy người dùng</EmptyTitle>
                <EmptyDescription>Thử đổi từ khóa tìm kiếm hoặc bộ lọc.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : null}
        </CardContent>
      </Card>

      <UserMembershipSheet
        userId={editingUser?.id ?? null}
        userEmail={editingUser?.email ?? ""}
        onClose={() => setEditingUser(null)}
        onChanged={users.reload}
      />
    </div>
  )
}
