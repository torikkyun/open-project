import { createFileRoute } from "@tanstack/react-router";

import { ResetPasswordPage } from "@/features/auth/reset-password-page";

export const Route = createFileRoute("/_auth/reset/")({
  validateSearch: (search: Record<string, unknown>) => ({
    token: typeof search.token === "string" ? search.token : undefined,
  }),
  component: ResetPasswordPageRoute,
});

function ResetPasswordPageRoute() {
  const { token } = Route.useSearch();
  return <ResetPasswordPage token={token} />;
}
