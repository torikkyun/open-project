import { FolderKanbanIcon } from "lucide-react"

import { PageHeader } from "@/components/page-header"
import { Badge } from "@/components/ui/badge"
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
import { useProjects } from "@/features/projects/hooks/use-projects"

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("vi-VN")
}

export function ProjectsPage() {
  const { query, setQuery, stats, projects } = useProjects()

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Dự án" description="Thống kê toàn bộ dự án trên hệ thống." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Tổng dự án" value={stats.data?.total} loading={stats.loading} />
        <StatCard label="Đang hoạt động" value={stats.data?.active} loading={stats.loading} />
        <StatCard label="Đã lưu trữ" value={stats.data?.archived} loading={stats.loading} />
        <StatCard label="Lượt thành viên" value={stats.data?.memberships} loading={stats.loading} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Danh sách dự án</CardTitle>
          <CardDescription>
            Trung bình {stats.data?.avg_members_per_project ?? 0} thành viên mỗi dự án.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Input
            placeholder="Tìm theo tên dự án"
            aria-label="Tìm dự án"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="max-w-sm"
          />
          {projects.loading ? (
            <Skeleton className="h-40 w-full" />
          ) : projects.data && projects.data.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tên</TableHead>
                  <TableHead>Chủ dự án</TableHead>
                  <TableHead>Thành viên</TableHead>
                  <TableHead>Quota (MB)</TableHead>
                  <TableHead>Ngày tạo</TableHead>
                  <TableHead>Trạng thái</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {projects.data?.map((project) => (
                  <TableRow key={project.id}>
                    <TableCell className="font-medium">{project.name}</TableCell>
                    <TableCell className="text-muted-foreground">{project.owner_email}</TableCell>
                    <TableCell>{project.member_count}</TableCell>
                    <TableCell>{project.storage_quota_mb ?? "mặc định"}</TableCell>
                    <TableCell>{formatDate(project.created_at)}</TableCell>
                    <TableCell>
                      {project.archived_at ? (
                        <Badge variant="secondary">Lưu trữ</Badge>
                      ) : (
                        <Badge variant="outline">Hoạt động</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : projects.data ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <FolderKanbanIcon />
                </EmptyMedia>
                <EmptyTitle>Không có dự án</EmptyTitle>
                <EmptyDescription>Thử đổi từ khóa tìm kiếm.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}

function StatCard({ label, value, loading }: { label: string; value?: number; loading: boolean }) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl font-semibold tabular-nums">
          {loading ? <Skeleton className="h-7 w-12" /> : (value ?? 0)}
        </CardTitle>
      </CardHeader>
    </Card>
  )
}
