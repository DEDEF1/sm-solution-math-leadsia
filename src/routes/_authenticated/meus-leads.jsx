import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Search, MessageCircle, RefreshCw, Briefcase, CalendarClock } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import StatusBadge, { STATUS_ORDER, LEAD_STATUS } from "@/components/StatusBadge";
import WhatsAppDialog from "@/components/WhatsAppDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { listMyLeads } from "@/lib/leads.functions";
import { formatDate, formatPhone } from "@/lib/constants";

export const Route = createFileRoute("/_authenticated/meus-leads")({
  head: () => ({ meta: [{ title: "Meus Leads · SM Solution Math Leads" }] }),
  component: MyLeadsPage,
});

function MyLeadsPage() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [waLead, setWaLead] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    const rows = await listMyLeads();
    setLeads(rows || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load().catch(() => setLoading(false));
  }, [load]);

  const filtered = useMemo(() => {
    return leads.filter((lead) => {
      const matchesStatus = status === "all" || lead.status === status;
      const term = search.trim().toLowerCase();
      const matchesSearch =
        !term ||
        (lead.company_name || "").toLowerCase().includes(term) ||
        (lead.contact_name || "").toLowerCase().includes(term) ||
        (lead.city || "").toLowerCase().includes(term);
      return matchesStatus && matchesSearch;
    });
  }, [leads, status, search]);

  return (
    <div>
      <PageHeader
        eyebrow="Carteira pessoal"
        title="Meus Leads"
        subtitle="Contatos reservados para você. Atualize o status, registre observações e abra a conversa no WhatsApp."
        actions={
          <Button variant="outline" size="sm" onClick={() => load()} className="gap-2">
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Atualizar
          </Button>
        }
      />

      <div className="surface mb-4 flex flex-col gap-2 p-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar empresa, contato ou cidade..."
            className="h-9 pl-9"
          />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="h-9 sm:w-[220px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os status</SelectItem>
            {STATUS_ORDER.map((s) => (
              <SelectItem key={s} value={s}>
                {LEAD_STATUS[s].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="surface space-y-3 p-5">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-12 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="surface flex flex-col items-center justify-center px-6 py-16 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Briefcase className="h-6 w-6" />
          </span>
          <p className="mt-4 font-heading text-base font-bold">Nenhum lead na sua carteira</p>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Assuma contatos na página de Leads Disponíveis para começar a prospectar.
          </p>
          <Button asChild className="mt-4" size="sm">
            <Link to="/leads">Ver leads disponíveis</Link>
          </Button>
        </div>
      ) : (
        <div className="surface overflow-hidden">
          <div className="hidden grid-cols-12 gap-3 border-b border-border bg-secondary/50 px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground md:grid">
            <div className="col-span-4">Empresa</div>
            <div className="col-span-2">Telefone</div>
            <div className="col-span-2">Status</div>
            <div className="col-span-2">Retorno</div>
            <div className="col-span-2 text-right">Ações</div>
          </div>
          <div className="divide-y divide-border">
            {filtered.map((lead) => (
              <div key={lead.id} className="grid grid-cols-1 gap-3 px-4 py-3.5 md:grid-cols-12 md:items-center md:px-5">
                <div className="md:col-span-4">
                  <Link
                    to="/lead/$leadId"
                    params={{ leadId: lead.id }}
                    className="block truncate text-sm font-semibold hover:text-primary"
                  >
                    {lead.company_name}
                  </Link>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {[lead.segment, lead.city && `${lead.city}${lead.state ? `, ${lead.state}` : ""}`]
                      .filter(Boolean)
                      .join(" · ") || "Sem segmento"}
                  </p>
                </div>
                <div className="text-xs text-muted-foreground md:col-span-2">
                  {lead.phone ? formatPhone(lead.phone) : "—"}
                </div>
                <div className="md:col-span-2">
                  <StatusBadge status={lead.status} />
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground md:col-span-2">
                  <CalendarClock className="h-3.5 w-3.5" />
                  {lead.follow_up_at ? formatDate(lead.follow_up_at) : "—"}
                </div>
                <div className="flex items-center gap-2 md:col-span-2 md:justify-end">
                  <Button asChild variant="outline" size="sm">
                    <Link to="/lead/$leadId" params={{ leadId: lead.id }}>
                      Abrir
                    </Link>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1.5 border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                    disabled={!lead.whatsapp && !lead.phone}
                    onClick={() => setWaLead(lead)}
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    WhatsApp
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <WhatsAppDialog open={!!waLead} onOpenChange={(v) => !v && setWaLead(null)} lead={waLead} />
    </div>
  );
}