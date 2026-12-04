import { useState } from "react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldGroup } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export function TestSendCard({ onSend }: { onSend: (to: string) => Promise<void> }) {
  const [to, setTo] = useState("")
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  async function send(event: React.FormEvent) {
    event.preventDefault()
    setMessage(null)
    setError(null)
    setSending(true)
    try {
      await onSend(to)
      setMessage("Đã gửi email thử.")
    } catch (caught) {
      setError((caught as Error).message)
    } finally {
      setSending(false)
    }
  }

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle>Gửi thử</CardTitle>
        <CardDescription>Dùng cấu hình trong Integration.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={send}>
          <FieldGroup>
            <Field orientation="horizontal">
              <Input
                type="email"
                aria-label="Email nhận thử"
                value={to}
                onChange={(event) => setTo(event.target.value)}
                placeholder="ban@example.com"
                required
              />
              <Button type="submit" disabled={sending}>
                {sending ? "Đang gửi..." : "Gửi"}
              </Button>
            </Field>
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
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
