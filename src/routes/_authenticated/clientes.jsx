import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Handshake, Loader2, MessageCircle } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import StatCard from "@/components/StatCard";
import { listClients } from "@/lib/crm.functions";
import { formatMoney } from "@/lib/crm-rules";
import { formatPhone, whatsappLink } from "@/lib/constants";

export const Route = createFileRoute("/_authenticated/clientes")({
  head: () => ({ meta: [{ title: "Carteira de clientes · SM Solution Math Leads" }] }),
  component: ClientsPage,
});

function ClientsPage() {
  const [clients, setClients] = useState(null);
  useEffect(() => {
    listClients().then(setClients).catch(() => setClients([]));
  }, []);
  const total = (clients || []).reduce((s, c) => s + c.contract_value, 0);

  return (
    <div>
      <PageHeader eyebrow="CRM" title="Carteira de clientes" subtitle="Empresas que fecharam contrato com a sua empresa." />
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <StatCard label="Clientes" value={clients?.length ?? 0} icon={Handshake} tone="emerald" loading={!clients} />
        <StatCard label="Valor total em contratos" value={formatMoney(total)} tone="primary" loading={!clients} />
        <StatCard
          label="Ticket médio"
          value={formatMoney(clients?.length ? total / clients.length : 0)}
          tone="navy"
          loading={!clients}
        />
      </div>
      <div className="surface overflow-x-auto">
        {!clients ? (
          <p className="flex items-center gap-2 p-5 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Carregando...
          </p>
        ) : clients.length === 0 ? (
          <p className="p-5 text-sm text-muted-foreground">
            Nenhum cliente ainda. Quando um lead for marcado como "Convertido", ele aparece aqui.
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-border text-left text-[11px] uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="p-3">Empresa</th>
                <th className="p-3">Contato</th>
                <th className="p-3">Serviço</th>
                <th className="p-3">Responsável</th>
                <th className="p-3 text-right">Contrato</th>
              </tr>
            </thead>
            <tbody>
              {clients.map((c) => {
                const wa = whatsappLink(c.whatsapp || c.phone);
                return (
                  <tr key={c.id} className="border-b border-border/60 last:border-0">
                    <td className="p-3">
                      <Link to="/lead/$leadId" params={{ leadId: c.id }} className="font-semibold hover:text-primary">
                        {c.company_name}
                      </Link>
                      <p className="text-[11px] text-muted-foreground">{[c.city, c.state].filter(Boolean).join(" · ")}</p>
                    </td>
                    <td className="p-3">
                      <p>{c.contact_name || "—"}</p>
                      <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                        {formatPhone(c.phone)}
                        {wa && (
                          <a href={wa} target="_blank" rel="noreferrer" className="text-emerald-600" aria-label="Abrir WhatsApp">
                            <MessageCircle className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </p>
                    </td>
                    <td className="p-3 text-muted-foreground">{c.service || "—"}</td>
                    <td className="p-3 text-muted-foreground">{c.assigned_to_name || "—"}</td>
                    <td className="p-3 text-right font-semibold">{formatMoney(c.contract_value)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
