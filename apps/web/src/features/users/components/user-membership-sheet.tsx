import { useState } from "react"
import { FolderKanbanIcon } from "lucide-react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { FieldLegend, FieldSet } from "@/components/ui/field"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useUserMemberships } from "@/features/users/hooks/use-user-memberships"

export function UserMembershipSheet({
  userId,
  userEmail,
  onClose,
  onChanged,
}: {
  userId: string | null
  userEmail: string
  onClose: () => void
  onChanged: () => void
}) {
  const open = userId !== null
  const { memberships, roles, projects, error, assign, remove } = useUserMemberships(userId, onChanged)

  const [projectId, setProjectId] = useState("")
  const [roleId, setRoleId] = useState("")

  const available = projects.data?.filter(
    (project) => !memberships.data?.some((membership) => membership.project_id === project.id)
  )

  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent className="w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Phân quyền dự án</SheetTitle>
          <SheetDescription>{userEmail}</SheetDescription>
        </SheetHeader>

        <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {memberships.loading ? (
            <Skeleton className="h-40 w-full" />
          ) : memberships.data && memberships.data.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Dự án</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="text-right">Hành động</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {memberships.data.map((membership) => (
                  <TableRow key={membership.project_id}>
                    <TableCell className="font-medium">{membership.project_name}</TableCell>
                    <TableCell>
                      <Select
                        items={roles.data?.map((role) => ({ value: role.id, label: role.name })) ?? []}
                        value={membership.role_template_id}
                        onValueChange={(value) => value && assign(membership.project_id, value)}
                      >
                        <SelectTrigger
                          size="sm"
                          className="w-32"
                          aria-label={`Role của ${membership.project_name}`}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {roles.data?.map((role) => (
                              <SelectItem key={role.id} value={role.id}>
                                {role.name}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="destructive" size="sm" onClick={() => remove(membership.project_id)}>
                        Xóa
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : memberships.data ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <FolderKanbanIcon />
                </EmptyMedia>
                <EmptyTitle>Chưa tham gia dự án nào</EmptyTitle>
                <EmptyDescription>Thêm người dùng vào dự án ở khung bên dưới.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : null}
        </div>

        <SheetFooter>
          <FieldSet>
            <FieldLegend variant="label">Thêm vào dự án</FieldLegend>
            <div className="flex flex-wrap gap-2">
              <Select
                items={available?.map((project) => ({ value: project.id, label: project.name })) ?? []}
                value={projectId}
                onValueChange={(value) => setProjectId(value ?? "")}
              >
                <SelectTrigger className="w-48" aria-label="Dự án">
                  <SelectValue placeholder="Chọn dự án" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {available?.map((project) => (
                      <SelectItem key={project.id} value={project.id}>
                        {project.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <Select
                items={roles.data?.map((role) => ({ value: role.id, label: role.name })) ?? []}
                value={roleId}
                onValueChange={(value) => setRoleId(value ?? "")}
              >
                <SelectTrigger className="w-36" aria-label="Role">
                  <SelectValue placeholder="Chọn role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {roles.data?.map((role) => (
                      <SelectItem key={role.id} value={role.id}>
                        {role.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <Button
                disabled={!projectId || !roleId}
                onClick={() => {
                  assign(projectId, roleId)
                  setProjectId("")
                  setRoleId("")
                }}
              >
                Thêm
              </Button>
            </div>
          </FieldSet>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
