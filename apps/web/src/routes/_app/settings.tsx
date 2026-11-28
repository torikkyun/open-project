import { createFileRoute } from "@tanstack/react-router";

import { SettingsPage } from "@/features/account/account-settings-page";

export const Route = createFileRoute("/_app/settings")({
  component: SettingsPage,
});
