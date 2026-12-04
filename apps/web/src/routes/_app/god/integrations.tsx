import { createFileRoute } from "@tanstack/react-router"

import { ProviderPage } from "@/features/email/provider-page"

export const Route = createFileRoute("/_app/god/integrations")({
  component: ProviderPage,
})
