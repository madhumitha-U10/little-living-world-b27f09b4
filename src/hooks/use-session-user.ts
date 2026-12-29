import { queryOptions, useQuery } from "@tanstack/react-query";
import { useHydrated } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const sessionUserQueryOptions = () =>
  queryOptions({
    queryKey: ["session-user"],
    queryFn: async () => {
      const { data } = await supabase.auth.getSession();
      return data.session ? { id: data.session.user.id, email: data.session.user.email ?? "" } : null;
    },
  });

/** Who is signed in, for display only. Undefined until the browser has checked. */
export function useSessionUser() {
  const hydrated = useHydrated();
  return useQuery({ ...sessionUserQueryOptions(), enabled: hydrated }).data;
}
