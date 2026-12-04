import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SM Solution Math Leads" },
      { name: "description", content: "Plataforma de prospecção e CRM para empresas." },
      { property: "og:title", content: "SM Solution Math Leads" },
      { property: "og:description", content: "Plataforma de prospecção e CRM para empresas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  beforeLoad: () => {
    throw redirect({ to: "/dashboard" });
  },
});
