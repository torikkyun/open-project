import { createFileRoute } from "@tanstack/react-router"

import { GodLayout } from "@/components/layout/god-layout"

export const Route = createFileRoute("/_app/god")({
  component: GodLayout,
})
