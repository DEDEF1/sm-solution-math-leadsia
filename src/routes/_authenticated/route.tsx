import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import Layout from "@/components/Layout";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/login", search: { returnTo: location.href } });
    // Primeira vez: a agência responde as perguntas de onboarding.
    const hasAgency = !!data.user.user_metadata?.agency;
    if (!hasAgency && location.pathname !== "/onboarding") throw redirect({ to: "/onboarding" });
  },
  component: () => (
    <Layout>
      <Outlet />
    </Layout>
  ),
});
