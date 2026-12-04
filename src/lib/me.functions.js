import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/lib/auth-middleware";

export const getMe = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => context.user);
