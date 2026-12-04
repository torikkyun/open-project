import { ScrollTextIcon } from "lucide-react"

import { PageHeader } from "@/components/page-header"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useAuditLog } from "@/features/audit/hooks/use-audit-log"

export function AuditLogPage() {
  const { action, setAction, logs } = useAuditLog()

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Audit log" description="Thao tác quản trị gần nhất." />

      {logs.error && (
        <Alert variant="destructive">
          <AlertDescription>{logs.error}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>100 bản ghi gần nhất</CardTitle>
          <CardDescription>Lọc theo mã hành động, ví dụ user.update.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Input
            placeholder="Lọc theo action"
            aria-label="Lọc audit log theo action"
            value={action}
            onChange={(event) => setAction(event.target.value)}
            className="max-w-sm"
          />
          {logs.loading ? (
            <Skeleton className="h-48 w-full" />
          ) : logs.data && logs.data.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Thời gian</TableHead>
                  <TableHead>Người thực hiện</TableHead>
                  <TableHead>Hành động</TableHead>
                  <TableHead>Đối tượng</TableHead>
                  <TableHead>IP</TableHead>
                  <TableHead>Dữ liệu</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.data?.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {new Date(log.created_at).toLocaleString("vi-VN")}
                    </TableCell>
                    <TableCell>{log.actor_email ?? "—"}</TableCell>
                    <TableCell className="font-mono text-xs">{log.action}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {log.entity_type}
                      {log.entity_id ? `:${log.entity_id}` : ""}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{log.ip || "—"}</TableCell>
                    <TableCell className="max-w-64">
                      <span className="block truncate font-mono text-xs text-muted-foreground" title={JSON.stringify(log.meta)}>
                        {Object.keys(log.meta).length ? JSON.stringify(log.meta) : "—"}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : logs.data ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <ScrollTextIcon />
                </EmptyMedia>
                <EmptyTitle>Chưa có bản ghi</EmptyTitle>
                <EmptyDescription>Chưa có thao tác quản trị nào khớp bộ lọc.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}
