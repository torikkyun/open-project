import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from "react"
import { useRouterState } from "@tanstack/react-router"
import { useQueryClient } from "@tanstack/react-query"

import type { User } from "@/api/types/users";
import { logout } from "@/api/endpoints/auth";
import { AUTH_EXPIRED_EVENT } from "@/api/client"
import { qk } from "@/services/query-keys"
import { useCurrentUser } from "@/services/auth.service"

type AuthContextValue = {
  user: User | null
  loading: boolean
  login: (user: User) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const isLoginRoute = useRouterState({
    select: (state) => state.location.pathname.startsWith("/login"),
  })
  const currentUserQuery = useCurrentUser(
    typeof window !== "undefined" && !isLoginRoute,
  )
  const user = currentUserQuery.data ?? null

  useEffect(() => {
    const expireSession = () =>
      queryClient.setQueryData<User | null>(qk.currentUser, null)
    window.addEventListener(AUTH_EXPIRED_EVENT, expireSession)
    return () => {
      window.removeEventListener(AUTH_EXPIRED_EVENT, expireSession)
    }
  }, [queryClient])

  const value = useMemo(
    () => ({
      user,
      loading: currentUserQuery.isPending,
      login: (nextUser: User) =>
        queryClient.setQueryData<User | null>(qk.currentUser, nextUser),
      logout: () => {
        void logout()
        queryClient.setQueryData<User | null>(qk.currentUser, null)
      },
    }),
    [currentUserQuery.isPending, queryClient, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error("useAuth must be used within AuthProvider")
  return context
}
