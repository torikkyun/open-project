import { LayoutDashboardIcon } from "lucide-react"

import { PageHeader } from "@/components/page-header"
import { Card, CardContent } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

export function DashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Bảng điều khiển" description="Khu vực làm việc chung của dự án." />
      <Card>
        <CardContent>
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <LayoutDashboardIcon />
              </EmptyMedia>
              <EmptyTitle>Chưa có nội dung</EmptyTitle>
              <EmptyDescription>
                Dashboard đang được xây dựng. Superadmin mở menu người dùng ở chân sidebar để vào
                God mode.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </CardContent>
      </Card>
    </div>
  )
}
