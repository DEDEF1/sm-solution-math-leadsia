import { createFileRoute } from "@tanstack/react-router";
import { RegisterPage } from "@/components/auth/RegisterPage";

export const Route = createFileRoute("/register")({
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
  component: RegisterPage,
});
