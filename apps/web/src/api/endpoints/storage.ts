import { api } from "@/api/client"
import type { StorageConfig } from "@/api/types"

export const storagePath = "/admin/storage"

export function updateStorage(body: StorageConfig) {
  return api<StorageConfig>(storagePath, {
    method: "PUT",
    body: JSON.stringify(body),
  })
}
