import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Search, MapPin, Phone, Building2, Sparkles, RefreshCw, Loader2, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { claimLead, listAvailableLeads } from "@/lib/leads.functions";
import { SEGMENT_OPTIONS, formatDate, formatPhone } from "@/lib/constants";
import { useAgency } from "@/lib/agency";

export const Route = createFileRoute("/_authenticated/leads")({
  head: () => ({ meta: [{ title: "Leads Disponíveis · SM Solution Math Leads" }] }),
  component: AvailableLeadsPage,
});

function AvailableLeadsPage() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [claimingId, setClaimingId] = useState(null);
  const [search, setSearch] = useState("");
  const agency = useAgency();
  const myNiches = agency?.niches || [];
  const nichesKey = myNiches.join(",");
  const [segment, setSegment] = useState("all");
  const [city, setCity] = useState("all");

  // Quando o perfil da agência carrega, já mostra os leads do nicho dela.
  useEffect(() => {
    if (nichesKey) setSegment("match");
  }, [nichesKey]);

  const load = useCallback(async () => {
    setLoading(true);
    const rows = await listAvailableLeads({
      data: {
        search: search.trim() || undefined,
        segment: segment === "all" || segment === "match" ? undefined : segment,
        segments: segment === "match" ? nichesKey.split(",") : undefined,
        city: city === "all" ? undefined : city,
      },
    });
    setLeads(rows || []);
    setLoading(false);
  }, [search, segment, city, nichesKey]);

  useEffect(() => {
    const timer = setTimeout(() => {
      load().catch(() => setLoading(false));
    }, 250);
    return () => clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    const timer = setInterval(() => {
      load().catch(() => {});
    }, 45000);
    return () => clearInterval(timer);
  }, [load]);

  const segments = SEGMENT_OPTIONS;
  const cities = [...new Set(leads.map((l) => l.city).filter(Boolean))].sort();

  const handleClaim = async (lead) => {
    setClaimingId(lead.id);
    try {
      const result = await claimLead({ data: { leadId: lead.id } });
      if (result.ok) {
        toast.success(result.message || "Lead reservado para você.");
        setLeads((prev) => prev.filter((l) => l.id !== lead.id));
      } else {
        toast.error(result.message || "Não foi possível assumir este contato.");
        load().catch(() => {});
      }
    } catch {
      toast.error("Não foi possível assumir este contato. Tente novamente.");
    } finally {
      setClaimingId(null);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Fila da equipe"
        title="Leads Disponíveis"
        subtitle="Contatos captados pelo agente de IA e ainda não assumidos. A reserva é imediata e exclusiva."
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
            placeholder="Buscar por empresa..."
            className="h-9 pl-9"
          />
        </div>
        <Select value={segment} onValueChange={setSegment}>
          <SelectTrigger className="h-9 sm:w-[200px]">
            <SelectValue placeholder="Segmento" />
          </SelectTrigger>
          <SelectContent>
            {myNiches.length > 0 && <SelectItem value="match">Nichos da minha agência</SelectItem>}
            <SelectItem value="all">Todos os segmentos</SelectItem>
            {segments.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={city} onValueChange={setCity}>
          <SelectTrigger className="h-9 sm:w-[180px]">
            <SelectValue placeholder="Cidade" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as cidades</SelectItem>
            {cities.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="surface h-[186px] animate-pulse bg-muted/40" />
          ))}
        </div>
      ) : leads.length === 0 ? (
        <div className="surface flex flex-col items-center justify-center px-6 py-16 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Sparkles className="h-6 w-6" />
          </span>
          <p className="mt-4 font-heading text-base font-bold">Nenhum lead disponível agora</p>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Assim que o agente de IA captar novos contatos, eles aparecem aqui automaticamente.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {leads.map((lead) => (
            <div key={lead.id} className="surface fade-up flex flex-col p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link
                    to="/lead/$leadId"
                    params={{ leadId: lead.id }}
                    className="block truncate font-heading text-[15px] font-bold leading-tight hover:text-primary"
                  >
                    {lead.company_name}
                  </Link>
                  <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-primary">
                    <Building2 className="h-3 w-3" />
                    {lead.segment || "Segmento não informado"}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                  Novo
                </span>
              </div>

              <div className="mt-3 space-y-1.5 text-xs text-muted-foreground">
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" />
                  {[lead.city, lead.state].filter(Boolean).join(", ") || "Localização não informada"}
                </p>
                <p className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5" />
                  {lead.phone ? formatPhone(lead.phone) : "Telefone não disponível"}
                </p>
                {lead.service && <p className="truncate">Serviço: {lead.service}</p>}
                <p className="text-[11px]">Captado em {formatDate(lead.captured_at)}</p>
              </div>

              <div className="mt-4 flex items-center gap-2">
                <Button
                  size="sm"
                  className="flex-1 gap-1.5"
                  disabled={claimingId === lead.id}
                  onClick={() => handleClaim(lead)}
                >
                  {claimingId === lead.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ArrowRight className="h-3.5 w-3.5" />
                  )}
                  Assumir Lead
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link to="/lead/$leadId" params={{ leadId: lead.id }}>
                    Detalhes
                  </Link>
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}