import { useEffect, useState } from "react"

import { api } from "@/api/client"

type ApiState<T> = { data: T | null; error: string | null; loading: boolean }

export function useApi<T>(path: string | null) {
  const [state, setState] = useState<ApiState<T>>({ data: null, error: null, loading: !!path })
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!path) return
    let alive = true
    setState((current) => ({ ...current, loading: true, error: null }))
    api<T>(path)
      .then((data) => alive && setState({ data, error: null, loading: false }))
      .catch((error: Error) => alive && setState({ data: null, error: error.message, loading: false }))
    return () => {
      alive = false
    }
  }, [path, tick])

  return { ...state, reload: () => setTick((value) => value + 1) }
}
