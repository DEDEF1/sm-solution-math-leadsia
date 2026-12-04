import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { getMe } from "@/lib/me.functions";

/** The signed-in team member with profile and role. Only used under the signed-in area. */
export function useAuth() {
  const fetchMe = useServerFn(getMe);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data: user, isLoading } = useQuery({ queryKey: ["me"], queryFn: () => fetchMe(), staleTime: 60_000 });

  async function logout() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/login", replace: true });
  }

  return { user: user ?? null, isLoadingAuth: isLoading, logout };
}
