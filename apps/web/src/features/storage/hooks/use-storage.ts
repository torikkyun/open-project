import { storagePath, updateStorage } from "@/api/endpoints/storage"
import type { StorageConfig } from "@/api/types"
import { useApi } from "@/hooks/use-api"

export function useStorage() {
  const storage = useApi<StorageConfig>(storagePath)

  async function save(body: StorageConfig) {
    await updateStorage(body)
    storage.reload()
  }

  return { storage, save }
}
