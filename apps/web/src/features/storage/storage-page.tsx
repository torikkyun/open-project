import { PageHeader } from "@/components/page-header"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { StorageForm } from "@/features/storage/components/storage-form"
import { useStorage } from "@/features/storage/hooks/use-storage"

export function StoragePage() {
  const { storage, save } = useStorage()

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Storage" description="Loại file được phép và dung lượng mỗi dự án." />
      {storage.loading && <Skeleton className="h-64 w-full max-w-2xl" />}
      {storage.error && (
        <Alert variant="destructive">
          <AlertDescription>{storage.error}</AlertDescription>
        </Alert>
      )}
      {storage.data && <StorageForm initial={storage.data} onSave={save} />}
    </div>
  )
}
