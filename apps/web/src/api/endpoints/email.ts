import { api } from "@/api/client"
import type { EmailProvider, EmailProviderUpdate, EmailTemplate, EmailTemplateUpdate } from "@/api/types"

export const emailTemplatesPath = "/admin/email/templates"
export const emailProviderPath = "/admin/email/provider"

export function updateEmailTemplate(key: string, body: EmailTemplateUpdate) {
  return api<EmailTemplate>(`${emailTemplatesPath}/${key}`, {
    method: "PUT",
    body: JSON.stringify(body),
  })
}

export function updateEmailProvider(body: EmailProviderUpdate) {
  return api<EmailProvider>(emailProviderPath, {
    method: "PUT",
    body: JSON.stringify(body),
  })
}

export function sendTestEmail(to: string) {
  return api<void>("/admin/email/test", {
    method: "POST",
    body: JSON.stringify({ to }),
  })
}
