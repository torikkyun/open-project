import { PageHeader } from "@/components/page-header"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { ProviderForm } from "@/features/email/components/provider-form"
import { useEmailProvider } from "@/features/email/hooks/use-email-provider"

export function ProviderPage() {
  const { provider, save } = useEmailProvider()

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Integration" description="Cấu hình nhà cung cấp email." />
      {provider.loading && <Skeleton className="h-72 w-full max-w-2xl" />}
      {provider.error && (
        <Alert variant="destructive">
          <AlertDescription>{provider.error}</AlertDescription>
        </Alert>
      )}
      {provider.data && <ProviderForm initial={provider.data} onSave={save} />}
    </div>
  )
}
