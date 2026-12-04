import { useState } from "react"

import { setToken } from "@/api/client"
import { login } from "@/api/endpoints/auth"

export function useLogin() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(email: string, password: string) {
    setPending(true)
    setError(null)
    try {
      const body = await login(email, password)
      setToken(body.access_token)
      return true
    } catch (caught) {
      setError((caught as Error).message)
      return false
    } finally {
      setPending(false)
    }
  }

  return { pending, error, submit }
}
