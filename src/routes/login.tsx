import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/components/auth/LoginPage";

export const Route = createFileRoute("/login")({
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
  component: LoginPage,
});
