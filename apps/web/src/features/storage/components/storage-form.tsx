import { useState } from "react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import type { StorageConfig } from "@/api/types"

export function StorageForm({
  initial,
  onSave,
}: {
  initial: StorageConfig
  onSave: (body: StorageConfig) => Promise<void>
}) {
  const [driver, setDriver] = useState(initial.driver)
  const [allowedMime, setAllowedMime] = useState(initial.allowed_mime.join(", "))
  const [maxFileMb, setMaxFileMb] = useState(String(initial.max_file_mb))
  const [defaultQuotaMb, setDefaultQuotaMb] = useState(String(initial.default_quota_mb))
  const [s3, setS3] = useState(JSON.stringify(initial.s3, null, 2))
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function save(event: React.FormEvent) {
    event.preventDefault()
    setMessage(null)
    setError(null)
    setSaving(true)
    try {
      await onSave({
        driver,
        allowed_mime: allowedMime
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        max_file_mb: Number(maxFileMb),
        default_quota_mb: Number(defaultQuotaMb),
        s3: s3.trim() ? JSON.parse(s3) : {},
      })
      setMessage("Đã lưu cấu hình.")
    } catch (caught) {
      setError((caught as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle>Cấu hình storage</CardTitle>
        <CardDescription>Áp dụng cho toàn bộ dự án chưa có quota riêng.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={save}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="storage-driver">Driver</FieldLabel>
              <Select value={driver} onValueChange={(value) => setDriver(value ?? "local")}>
                <SelectTrigger className="w-48" id="storage-driver">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="local">Local</SelectItem>
                    <SelectItem value="s3">S3</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="storage-mime">Loại file được phép</FieldLabel>
              <Textarea
                id="storage-mime"
                value={allowedMime}
                onChange={(event) => setAllowedMime(event.target.value)}
                placeholder="image/png, application/pdf"
                rows={2}
              />
              <FieldDescription>Cách nhau bằng dấu phẩy. Để trống = cho phép tất cả.</FieldDescription>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="storage-max-file">File tối đa (MB)</FieldLabel>
                <Input
                  id="storage-max-file"
                  type="number"
                  min={1}
                  value={maxFileMb}
                  onChange={(event) => setMaxFileMb(event.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="storage-quota">Quota mỗi dự án (MB)</FieldLabel>
                <Input
                  id="storage-quota"
                  type="number"
                  min={1}
                  value={defaultQuotaMb}
                  onChange={(event) => setDefaultQuotaMb(event.target.value)}
                />
              </Field>
            </div>
            {driver === "s3" && (
              <Field>
                <FieldLabel htmlFor="storage-s3">Thông tin S3 (JSON)</FieldLabel>
                <Textarea
                  id="storage-s3"
                  value={s3}
                  onChange={(event) => setS3(event.target.value)}
                  rows={5}
                  className="font-mono text-xs"
                />
              </Field>
            )}
            {message && (
              <Alert>
                <AlertDescription>{message}</AlertDescription>
              </Alert>
            )}
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <Button type="submit" className="self-start" disabled={saving}>
              {saving ? "Đang lưu..." : "Lưu"}
            </Button>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
