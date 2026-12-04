import { createFileRoute, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/_app/god/")({
  beforeLoad: () => {
    throw redirect({ to: "/god/users" })
  },
})
