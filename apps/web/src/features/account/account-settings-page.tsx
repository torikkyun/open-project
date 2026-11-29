import { useAuth } from "@/context/auth-provider";
import { ProfileCard } from "./components/profile-card";
import { ApiTokensCard } from "./components/api-tokens-card";
import { AppSettingsCard } from "./components/appearance-card";

export function SettingsPage() {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <main className="h-full overflow-auto p-4 sm:p-6">
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <div className="shrink-0">
          <h1 className="text-xl font-semibold">Cài đặt</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Quản lý thông tin cá nhân dùng trong không gian làm việc.
          </p>
        </div>

        <ProfileCard user={user} />
        <ApiTokensCard />
        <AppSettingsCard />
      </div>
    </main>
  );
}

