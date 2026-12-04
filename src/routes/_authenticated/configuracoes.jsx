import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { LogOut, ShieldCheck, User, Bot, Users, MessageCircle, ExternalLink } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/AuthContext";
import { formatDateTime } from "@/lib/constants";

export const Route = createFileRoute("/_authenticated/configuracoes")({
  head: () => ({ meta: [{ title: "Configurações · SM Solution Math Leads" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === "admin";

  return (
    <div>
      <PageHeader
        eyebrow="Conta"
        title="Configurações"
        subtitle="Seus dados de acesso e os atalhos de administração do sistema."
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="surface p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy font-heading text-sm font-extrabold text-white">
              {(user?.full_name || user?.email || "SM")
                .split(" ")
                .filter(Boolean)
                .slice(0, 2)
                .map((p) => p[0])
                .join("")
                .toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate font-heading text-base font-bold">{user?.full_name || "Funcionário"}</p>
              <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
            </div>
          </div>

          <dl className="mt-5 space-y-2.5 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Nível de acesso</dt>
              <dd className="flex items-center gap-1.5 font-medium">
                {isAdmin && <ShieldCheck className="h-3.5 w-3.5 text-primary" />}
                {isAdmin ? "Administrador" : "Funcionário"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Conta criada em</dt>
              <dd className="font-medium">{formatDateTime(user?.created_date)}</dd>
            </div>
          </dl>

          <Button variant="outline" onClick={() => logout()} className="mt-5 w-full gap-2">
            <LogOut className="h-4 w-4" />
            Sair da conta
          </Button>
        </div>

        <div className="space-y-4 lg:col-span-2">
          <div className="surface p-5">
            <h2 className="font-heading text-base font-bold">Sobre o sistema</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              SM Solution Math Leads é a plataforma de prospecção e CRM da sua empresa. O agente de IA capta
              empresas com potencial de compra, distribui os contatos para a equipe e registra todo o histórico de
              prospecção.
            </p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <div className="flex items-center gap-2 rounded-lg border border-border p-3 text-xs">
                <MessageCircle className="h-4 w-4 text-emerald-600" />
                Prospecção pelo WhatsApp com mensagem revisada
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-border p-3 text-xs">
                <Bot className="h-4 w-4 text-primary" />
                Captação automática via OpenStreetMap
              </div>
            </div>
          </div>

          {isAdmin && (
            <div className="surface p-5">
              <h2 className="font-heading text-base font-bold">Administração</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Configurações exclusivas do administrador da conta.
              </p>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                <Button asChild variant="outline" className="justify-start gap-2">
                  <Link to="/agente">
                    <Bot className="h-4 w-4 text-primary" />
                    Agente de IA e integrações
                  </Link>
                </Button>
                <Button asChild variant="outline" className="justify-start gap-2">
                  <Link to="/funcionarios">
                    <Users className="h-4 w-4 text-primary" />
                    Funcionários e permissões
                  </Link>
                </Button>
                <Button asChild variant="outline" className="justify-start gap-2">
                  <Link to="/relatorios">
                    <User className="h-4 w-4 text-primary" />
                    Relatórios de desempenho
                  </Link>
                </Button>
                <Button asChild variant="outline" className="justify-start gap-2">
                  <Link to="/atividades">
                    <ExternalLink className="h-4 w-4 text-primary" />
                    Histórico de atividades
                  </Link>
                </Button>
              </div>
            </div>
          )}

          <div className="rounded-xl border border-dashed border-border p-4 text-xs leading-relaxed text-muted-foreground">
            <p className="font-semibold text-foreground">Precisa de suporte humano?</p>
            <p className="mt-1">
              Fale com o suporte da plataforma pelo e-mail{" "}
              <a className="font-medium text-primary underline" href="mailto:soluctionmath@gmail.com">soluctionmath@gmail.com</a>{" "}
              ou pelo WhatsApp{" "}
              <a className="font-medium text-primary underline" href="https://wa.me/5511939157368" target="_blank" rel="noreferrer">(11) 93915-7368</a>.
              Para dúvidas rápidas, o Suporte IA responde com base no manual.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}