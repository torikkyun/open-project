import { useEffect, useState } from "react"

import { getToken, setToken } from "@/api/client"
import { getMe } from "@/api/endpoints/auth"
import type { Me } from "@/api/types"

export function useMe() {
  const [me, setMe] = useState<Me | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!getToken()) {
      setLoading(false)
      return
    }
    getMe()
      .then(setMe)
      .catch(() => {
        setToken(null)
        setMe(null)
      })
      .finally(() => setLoading(false))
  }, [])

  return { me, loading }
}
