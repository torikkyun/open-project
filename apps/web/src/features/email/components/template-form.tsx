import { useState } from "react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import type { EmailTemplate, EmailTemplateUpdate } from "@/api/types"

export function TemplateForm({
  template,
  options,
  selectedKey,
  onSelect,
  onSave,
}: {
  template: EmailTemplate
  options: EmailTemplate[]
  selectedKey: string
  onSelect: (key: string) => void
  onSave: (key: string, body: EmailTemplateUpdate) => Promise<void>
}) {
  const [subject, setSubject] = useState(template.subject)
  const [body, setBody] = useState(template.body_html)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function save(event: React.FormEvent) {
    event.preventDefault()
    setMessage(null)
    setError(null)
    setSaving(true)
    try {
      await onSave(selectedKey, { subject, body_html: body })
      setMessage("Đã lưu template.")
    } catch (caught) {
      setError((caught as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="template-key">Template</FieldLabel>
          <Select value={selectedKey} onValueChange={(value) => value && onSelect(value)}>
            <SelectTrigger className="w-64" id="template-key">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {options.map((option) => (
                  <SelectItem key={option.key} value={option.key}>
                    {option.key}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel htmlFor="template-subject">Tiêu đề</FieldLabel>
          <Input
            id="template-subject"
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            required
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="template-body">Nội dung (HTML)</FieldLabel>
          <Textarea
            id="template-body"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={8}
            className="font-mono text-xs"
          />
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
        <Button type="submit" className="self-start" disabled={saving}>
          {saving ? "Đang lưu..." : "Lưu"}
        </Button>
      </FieldGroup>
    </form>
  )
}
