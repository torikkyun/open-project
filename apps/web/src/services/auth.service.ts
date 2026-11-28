import { useQuery } from "@tanstack/react-query";

import { currentUser } from "@/api/endpoints/users";
import type { User } from "@/api/types/users";
import { qk } from "./query-keys";

// The signed-in user, read once per session. A 401 is handled by the API
// client, which clears this entry through the auth-expired event.
export function useCurrentUser(enabled: boolean) {
  return useQuery<User | null>({
    queryKey: qk.currentUser,
    queryFn: () => currentUser(),
    enabled,
    retry: false,
    staleTime: Infinity,
  });
}
