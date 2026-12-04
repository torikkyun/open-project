import { useState } from "react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import type { EmailProvider, EmailProviderUpdate } from "@/api/types"

export function ProviderForm({
  initial,
  onSave,
}: {
  initial: EmailProvider
  onSave: (body: EmailProviderUpdate) => Promise<void>
}) {
  const [host, setHost] = useState(initial.host)
  const [port, setPort] = useState(String(initial.port))
  const [username, setUsername] = useState(initial.username)
  const [secret, setSecret] = useState("")
  const [fromEmail, setFromEmail] = useState(initial.from_email)
  const [useTls, setUseTls] = useState(initial.use_tls)
  const [enabled, setEnabled] = useState(initial.enabled)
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
        driver: "smtp",
        host,
        port: Number(port),
        username,
        secret: secret || null,
        from_email: fromEmail,
        use_tls: useTls,
        enabled,
      })
      setSecret("")
      setMessage("Đã lưu cấu hình email provider.")
    } catch (caught) {
      setError((caught as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle>Email provider (SMTP)</CardTitle>
        <CardDescription>{initial.has_secret ? "Đã có mật khẩu được lưu." : "Chưa có mật khẩu."}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={save}>
          <FieldGroup>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="provider-host">Host</FieldLabel>
                <Input
                  id="provider-host"
                  value={host}
                  onChange={(event) => setHost(event.target.value)}
                  placeholder="smtp.gmail.com"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="provider-port">Port</FieldLabel>
                <Input
                  id="provider-port"
                  type="number"
                  value={port}
                  onChange={(event) => setPort(event.target.value)}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="provider-username">Username</FieldLabel>
                <Input
                  id="provider-username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="provider-secret">Mật khẩu</FieldLabel>
                <Input
                  id="provider-secret"
                  type="password"
                  value={secret}
                  onChange={(event) => setSecret(event.target.value)}
                  placeholder="Để trống = giữ nguyên"
                />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="provider-from">Email gửi đi</FieldLabel>
              <Input
                id="provider-from"
                type="email"
                value={fromEmail}
                onChange={(event) => setFromEmail(event.target.value)}
                placeholder="no-reply@example.com"
              />
            </Field>
            <Field orientation="horizontal">
              <Switch id="provider-tls" checked={useTls} onCheckedChange={setUseTls} />
              <FieldLabel htmlFor="provider-tls">Dùng TLS</FieldLabel>
            </Field>
            <Field orientation="horizontal">
              <Switch id="provider-enabled" checked={enabled} onCheckedChange={setEnabled} />
              <FieldLabel htmlFor="provider-enabled">Bật gửi email</FieldLabel>
            </Field>
            <FieldDescription>Gửi thử ở trang Email template.</FieldDescription>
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
