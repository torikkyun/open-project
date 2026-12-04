import { useState } from "react"

import { PageHeader } from "@/components/page-header"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { TemplateForm } from "@/features/email/components/template-form"
import { TestSendCard } from "@/features/email/components/test-send-card"
import { useEmailTemplates } from "@/features/email/hooks/use-email-templates"

export function TemplatesPage() {
  const { templates, saveTemplate, sendTest } = useEmailTemplates()
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const current = templates.data?.find((template) => template.key === selectedKey) ?? templates.data?.[0]

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Email template" description="Nội dung email gửi cho người dùng." />

      {templates.loading && <Skeleton className="h-64 w-full max-w-2xl" />}
      {templates.error && (
        <Alert variant="destructive">
          <AlertDescription>{templates.error}</AlertDescription>
        </Alert>
      )}

      {templates.data && templates.data.length === 0 && (
        <Alert>
          <AlertDescription>Chưa có template. Chạy seed để tạo verify_email.</AlertDescription>
        </Alert>
      )}

      {current && (
        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle>Template</CardTitle>
            <CardDescription>Cập nhật lần cuối: {new Date(current.updated_at).toLocaleString("vi-VN")}</CardDescription>
          </CardHeader>
          <CardContent>
            <TemplateForm
              key={current.key}
              template={current}
              selectedKey={current.key}
              onSelect={setSelectedKey}
              options={templates.data ?? []}
              onSave={saveTemplate}
            />
          </CardContent>
        </Card>
      )}

      <TestSendCard onSend={sendTest} />
    </div>
  )
}
