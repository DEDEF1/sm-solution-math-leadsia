import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Inbox, Flame, Briefcase, MessagesSquare, FileText, Trophy, XCircle, ArrowRight, RefreshCw } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import PageHeader from "@/components/PageHeader";
import CrmSummary from "@/components/CrmSummary";
import StatCard from "@/components/StatCard";
import StatusBadge from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/AuthContext";
import { getDashboard } from "@/lib/leads.functions";
import { formatDate } from "@/lib/constants";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard · SM Solution Math Leads" }] }),
  component: DashboardPage,
});

const sum = (map, keys) => keys.reduce((acc, k) => acc + (map?.[k] || 0), 0);

function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const isAdmin = user?.role === "admin";

  const load = useCallback(async () => {
    const result = await getDashboard();
    setData(result);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(() => {
      load().catch(() => {});
    }, 30000);
    return () => clearInterval(timer);
  }, [load]);

  const scope = isAdmin ? data?.allByStatus || {} : data?.myByStatus || {};
  const myTotal = Object.values(data?.myByStatus || {}).reduce((a, b) => a + b, 0);

  const kpis = [
    { label: "Leads disponíveis", value: data?.available ?? 0, hint: "Livres para assumir", icon: Inbox, tone: "primary" },
    { label: "Captados hoje", value: data?.capturedToday ?? 0, hint: "Pelo agente de IA", icon: Flame, tone: "sky" },
    { label: "Meus leads", value: myTotal, hint: "Em prospecção", icon: Briefcase, tone: "navy" },
    {
      label: "Em contato",
      value: sum(scope, ["primeiro_contato", "aguardando_resposta", "em_negociacao"]),
      hint: "Conversas ativas",
      icon: MessagesSquare,
      tone: "violet",
    },
    { label: "Propostas enviadas", value: scope.proposta_enviada || 0, hint: "Aguardando retorno", icon: FileText, tone: "amber" },
    { label: "Convertidos", value: scope.convertido || 0, hint: "Novos clientes", icon: Trophy, tone: "emerald" },
    { label: "Perdidos", value: scope.perdido || 0, hint: "Sem avanço", icon: XCircle, tone: "rose" },
  ];

  const funnel = [
    { name: "Novo", value: scope.novo || 0, color: "#0EA5E9" },
    { name: "Em contato", value: sum(scope, ["primeiro_contato", "aguardando_resposta"]), color: "#7C3AED" },
    { name: "Negociação", value: scope.em_negociacao || 0, color: "#F59E0B" },
    { name: "Proposta", value: scope.proposta_enviada || 0, color: "#6366F1" },
    { name: "Convertido", value: scope.convertido || 0, color: "#10B981" },
  ];

  const firstName = (user?.full_name || "").split(" ")[0];

  return (
    <div>
      <PageHeader
        eyebrow={isAdmin ? "Visão administrativa" : "Painel comercial"}
        title={firstName ? `Olá, ${firstName}` : "Dashboard"}
        subtitle={
          isAdmin
            ? "Indicadores de toda a operação de prospecção da sua empresa."
            : "Seus indicadores de prospecção e os leads que estão esperando contato."
        }
        actions={
          <>
            <Button variant="outline" size="sm" onClick={load} className="gap-2">
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Atualizar
            </Button>
            <Button asChild size="sm" className="gap-2">
              <Link to="/leads">
                Ver leads disponíveis
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        {kpis.map((k) => (
          <StatCard key={k.label} {...k} loading={loading} />
        ))}
      </div>

      <CrmSummary />

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="surface p-5 lg:col-span-2">
          <div className="mb-4">
            <h2 className="font-heading text-base font-bold">Leads captados por dia</h2>
            <p className="text-xs text-muted-foreground">Últimos 7 dias</p>
          </div>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.daily || []} margin={{ top: 4, right: 4, bottom: 0, left: -18 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="dia" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#64748B" }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#64748B" }} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E2E8F0", fontSize: 12 }} />
                <Bar dataKey="leads" name="Leads" fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={38} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface p-5">
          <h2 className="font-heading text-base font-bold">Funil de prospecção</h2>
          <p className="text-xs text-muted-foreground">{isAdmin ? "Toda a operação" : "Seus contatos"}</p>
          <div className="mt-2 h-[180px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={funnel} dataKey="value" innerRadius={48} outerRadius={72} paddingAngle={3} stroke="none">
                  {funnel.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E2E8F0", fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 space-y-1.5">
            {funnel.map((f) => (
              <div key={f.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <span className="h-2 w-2 rounded-full" style={{ background: f.color }} />
                  {f.name}
                </span>
                <span className="font-semibold">{f.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="surface mt-4 overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="font-heading text-base font-bold">Leads recentes</h2>
          <Link to="/meus-leads" className="text-xs font-semibold text-primary hover:underline">
            Ver meus leads
          </Link>
        </div>
        {loading ? (
          <div className="space-y-3 p-5">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-10 animate-pulse rounded-lg bg-muted" />
            ))}
          </div>
        ) : (data?.recent || []).length === 0 ? (
          <div className="px-5 py-10 text-center">
            <p className="text-sm font-medium">Nenhum lead ainda.</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {isAdmin
                ? "Configure o Agente de IA para começar a captação automática."
                : "Aguarde novos contatos captados pelo agente de IA."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {data.recent.map((lead) => (
              <Link
                key={lead.id}
                to="/lead/$leadId"
                params={{ leadId: lead.id }}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-secondary/60"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{lead.company_name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {[lead.segment, lead.city && `${lead.city}${lead.state ? `, ${lead.state}` : ""}`, lead.service]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="hidden text-[11px] text-muted-foreground sm:block">
                    {lead.assigned_to_name ? lead.assigned_to_name : formatDate(lead.captured_at)}
                  </span>
                  <StatusBadge status={lead.status} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}