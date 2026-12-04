import { createFileRoute } from "@tanstack/react-router";
import { ForgotPasswordPage } from "@/components/auth/ForgotPasswordPage";

export const Route = createFileRoute("/forgot-password")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Acesso · SM Solution Math Leads" },
      { name: "description", content: "Acesse sua plataforma de prospecção e CRM." },
      { property: "og:title", content: "Acesso · SM Solution Math Leads" },
      { property: "og:description", content: "Acesse sua plataforma de prospecção e CRM." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ForgotPasswordPage,
});
