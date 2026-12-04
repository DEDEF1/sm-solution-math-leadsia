import { createMiddleware } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { loadUser } from "@/lib/sr.server";

// Signed-in caller with profile and role: sets `context.user`.
export const requireUser = createMiddleware({ type: "function" })
  .middleware([requireSupabaseAuth])
  .server(async ({ next, context }) => {
    const user = await loadUser(context.userId);
    if (!user) throw Object.assign(new Error("Unauthorized"), { status: 401 });
    return next({ context: { user } });
  });
