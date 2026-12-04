import { createFileRoute } from "@tanstack/react-router"

import { TemplatesPage } from "@/features/email/templates-page"

export const Route = createFileRoute("/_app/god/email-templates")({
  component: TemplatesPage,
})
