import { emailTemplatesPath, sendTestEmail, updateEmailTemplate } from "@/api/endpoints/email"
import type { EmailTemplate, EmailTemplateUpdate } from "@/api/types"
import { useApi } from "@/hooks/use-api"

export function useEmailTemplates() {
  const templates = useApi<EmailTemplate[]>(emailTemplatesPath)

  async function saveTemplate(key: string, body: EmailTemplateUpdate) {
    await updateEmailTemplate(key, body)
    templates.reload()
  }

  async function sendTest(to: string) {
    await sendTestEmail(to)
  }

  return { templates, saveTemplate, sendTest }
}
