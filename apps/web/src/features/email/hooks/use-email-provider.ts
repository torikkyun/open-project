import { emailProviderPath, updateEmailProvider } from "@/api/endpoints/email"
import type { EmailProvider, EmailProviderUpdate } from "@/api/types"
import { useApi } from "@/hooks/use-api"

export function useEmailProvider() {
  const provider = useApi<EmailProvider>(emailProviderPath)

  async function save(body: EmailProviderUpdate) {
    await updateEmailProvider(body)
    provider.reload()
  }

  return { provider, save }
}
