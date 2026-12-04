import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2, Trophy, Percent, AlertTriangle, Users, TrendingUp } from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import PageHeader from "@/components/PageHeader";
import StatCard from "@/components/StatCard";
import StatusBadge, { LEAD_STATUS, STATUS_ORDER } from "@/components/StatusBadge";
import { getReports } from "@/lib/admin.functions";
import { useAuth } from "@/lib/AuthContext";

export const Route = createFileRoute("/_authenticated/relatorios")({
  head: () => ({ meta: [{ title: "Relatórios · SM Solution Math Leads" }] }),
  component: ReportsPage,
});

function ReportsPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const isAdmin = user?.role === "admin";

  useEffect(() => {
    if (user && !isAdmin) {
      setLoading(false);
      return;
    }
    getReports()
      .then((result) => setData(result))
      .finally(() => setLoading(false));
  }, [user, isAdmin]);

  if (!isAdmin) {
    return (
      <div className="surface flex flex-col items-center justify-center px-6 py-16 text-center">
        <p className="font-heading text-base font-bold">Relatórios restritos</p>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          Os relatórios de desempenho da equipe são exclusivos do administrador.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="surface flex h-64 items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const kpis = [
    { label: "Leads na base", value: data?.total ?? 0, hint: "Total captado", icon: TrendingUp, tone: "primary" },
    { label: "Convertidos", value: data?.convertedCount ?? 0, hint: "Novos clientes", icon: Trophy, tone: "emerald" },
    { label: "Taxa de conversão", value: `${data?.conversionRate ?? 0}%`, hint: "Sobre negociações encerradas", icon: Percent, tone: "sky" },
    { label: "Contatos inválidos", value: data?.invalidCount ?? 0, hint: "Bloqueados para redistribuição", icon: AlertTriangle, tone: "rose" },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Inteligência comercial"
        title="Relatórios"
        subtitle="Desempenho da captação e da equipe de prospecção."
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((k) => (
          <StatCard key={k.label} {...k} />
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="surface p-5 lg:col-span-2">
          <h2 className="font-heading text-base font-bold">Leads captados por dia</h2>
          <p className="text-xs text-muted-foreground">Últimos 14 dias</p>
          <div className="mt-4 h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.daily || []} margin={{ top: 4, right: 4, bottom: 0, left: -18 }}>
                <defs>
                  <linearGradient id="leadArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2563EB" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#2563EB" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="dia" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "#64748B" }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#64748B" }} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E2E8F0", fontSize: 12 }} />
                <Area type="monotone" dataKey="leads" name="Leads" stroke="#2563EB" strokeWidth={2} fill="url(#leadArea)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface p-5">
          <h2 className="font-heading text-base font-bold">Leads por status</h2>
          <p className="text-xs text-muted-foreground">Base completa</p>
          <div className="mt-4 h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={STATUS_ORDER.map((s) => ({ name: LEAD_STATUS[s].label, total: data?.byStatus?.[s] || 0 }))}
                layout="vertical"
                margin={{ top: 0, right: 8, bottom: 0, left: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
                <XAxis type="number" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "#64748B" }} allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={110}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 10, fill: "#64748B" }}
                />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E2E8F0", fontSize: 12 }} />
                <Bar dataKey="total" name="Leads" fill="#0D2852" radius={[0, 4, 4, 0]} maxBarSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="surface mt-4 overflow-hidden">
        <div className="flex items-center gap-2 border-b border-border px-5 py-4">
          <Users className="h-4 w-4 text-primary" />
          <h2 className="font-heading text-base font-bold">Desempenho por funcionário</h2>
        </div>
        {(data?.employees || []).length === 0 ? (
          <p className="px-5 py-8 text-sm text-muted-foreground">Nenhum lead assumido pela equipe ainda.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/50 text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-5 py-2.5 text-left font-semibold">Funcionário</th>
                  <th className="px-5 py-2.5 text-right font-semibold">Leads</th>
                  <th className="px-5 py-2.5 text-right font-semibold">Em contato</th>
                  <th className="px-5 py-2.5 text-right font-semibold">Convertidos</th>
                  <th className="px-5 py-2.5 text-right font-semibold">Inválidos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.employees.map((emp) => (
                  <tr key={emp.name}>
                    <td className="px-5 py-3 font-medium">{emp.name}</td>
                    <td className="px-5 py-3 text-right">{emp.total}</td>
                    <td className="px-5 py-3 text-right">{emp.contacted}</td>
                    <td className="px-5 py-3 text-right font-semibold text-emerald-700">{emp.converted}</td>
                    <td className="px-5 py-3 text-right text-rose-600">{emp.invalid}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="surface mt-4 overflow-hidden">
        <div className="border-b border-border px-5 py-4">
          <h2 className="font-heading text-base font-bold">Empresas convertidas em clientes</h2>
        </div>
        {(data?.clients || []).length === 0 ? (
          <p className="px-5 py-8 text-sm text-muted-foreground">Nenhuma conversão registrada ainda.</p>
        ) : (
          <div className="divide-y divide-border">
            {data.clients.map((client) => (
              <div key={client.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                <div>
                  <p className="text-sm font-semibold">{client.company_name}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {[client.city, client.service].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[11px] text-muted-foreground">{client.assigned_to_name || "—"}</span>
                  <StatusBadge status="convertido" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}