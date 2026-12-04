import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Bot, Globe, Loader2, Play, Save, ShieldAlert, CheckCircle2, AlertTriangle, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/PageHeader";
import TagInput from "@/components/TagInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { getAgentState, runAgentNow, saveAgentConfig, testIntegration } from "@/lib/agent.functions";
import { OSM_PLACE_TYPE_OPTIONS } from "@/lib/osm-tags";
import { INTERVAL_OPTIONS, REGION_OPTIONS, SEGMENT_OPTIONS, SERVICE_OPTIONS, formatDateTime } from "@/lib/constants";
import { useAuth } from "@/lib/AuthContext";

export const Route = createFileRoute("/_authenticated/agente")({
  head: () => ({ meta: [{ title: "Agente de IA · SM Solution Math Leads" }] }),
  component: AgentPage,
});

function ChipToggle({ active, children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1.5 text-[12px] font-medium transition-all",
        active
          ? "border-primary bg-primary text-white shadow-sm shadow-primary/25"
          : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
      )}
    >
      {children}
    </button>
  );
}

function AgentPage() {
  const { user } = useAuth();
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [denied, setDenied] = useState(false);
  const [testing, setTesting] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [running, setRunning] = useState(false);
  const [form, setForm] = useState(null);

  const load = useCallback(async () => {
    try {
      const result = await getAgentState();
      setState(result);
      setForm({
        enabled: !!result.config.enabled,
        leads_per_day: result.config.leads_per_day || 20,
        interval_minutes: result.config.interval_minutes || 60,
        region: result.config.region || "Todo o Brasil",
        segments: result.config.segments || [],
        place_types: result.config.place_types || [],
        cities: result.config.cities || [],
        radius_km: result.config.radius_km || 10,
        services: result.config.services || [],
      });
      setDenied(false);
    } catch (error) {
      if (error?.status === 403 || String(error?.message || "").includes("restrito")) setDenied(true);
      else throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load().catch(() => setLoading(false));
  }, [load]);

  const toggleIn = (key, value) => {
    setForm((prev) => {
      const list = prev[key] || [];
      return { ...prev, [key]: list.includes(value) ? list.filter((v) => v !== value) : [...list, value] };
    });
  };

  const handleTest = async () => {
    setTesting(true);
    try {
      const result = await testIntegration();
      if (result.ok) toast.success(result.message);
      else toast.error(result.message);
      await load();
    } catch {
      toast.error("Falha ao validar a conexão.");
    } finally {
      setTesting(false);
    }
  };

  const handleSaveConfig = async () => {
    setSavingConfig(true);
    try {
      const result = await saveAgentConfig({
        data: { ...form, radius_km: Math.min(50, Math.max(1, Number(form?.radius_km) || 10)) },
      });
      toast.success(result.message);
      await load();
    } catch {
      toast.error("Não foi possível salvar a configuração.");
    } finally {
      setSavingConfig(false);
    }
  };

  const handleRun = async () => {
    setRunning(true);
    try {
      const result = await runAgentNow();
      if (result.ok) toast.success(result.message);
      else toast.error(result.message);
      await load();
    } catch {
      toast.error("Não foi possível executar o agente.");
    } finally {
      setRunning(false);
    }
  };

  if (loading) {
    return (
      <div className="surface flex h-64 items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (denied || user?.role !== "admin") {
    return (
      <div className="surface flex flex-col items-center justify-center px-6 py-16 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
          <ShieldAlert className="h-6 w-6" />
        </span>
        <p className="mt-4 font-heading text-base font-bold">Área restrita a administradores</p>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          A configuração do agente de captação e das integrações é exclusiva do administrador da conta.
        </p>
      </div>
    );
  }

  const checkStatus = state?.integration?.last_check_status;
  const statusStyles =
    checkStatus === "ok"
      ? { label: "Conectada", badge: "bg-emerald-50 text-emerald-700 ring-emerald-200", icon: <CheckCircle2 className="h-3 w-3" /> }
      : checkStatus === "error"
        ? { label: "Indisponível", badge: "bg-rose-50 text-rose-700 ring-rose-200", icon: <AlertTriangle className="h-3 w-3" /> }
        : { label: "Não verificada", badge: "bg-amber-50 text-amber-700 ring-amber-200", icon: <AlertTriangle className="h-3 w-3" /> };
  const progress = Math.min(100, Math.round(((state?.capturedToday || 0) / (form?.leads_per_day || 20)) * 100));

  return (
    <div>
      <PageHeader
        eyebrow="Automação comercial"
        title="Agente de IA"
        subtitle="Configure a captação automática de empresas com potencial de compra e acompanhe cada execução."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => load()} className="gap-2">
              <RefreshCw className="h-4 w-4" />
              Atualizar
            </Button>
            <Button size="sm" onClick={handleRun} disabled={running} className="gap-2">
              {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              Executar agora
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="surface p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-heading text-base font-bold">Integração de captação</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Fonte dos dados públicos de empresas utilizada pelo agente.
                </p>
              </div>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1",
                  statusStyles.badge
                )}
              >
                {statusStyles.icon}
                {statusStyles.label}
              </span>
            </div>

            <div className="mt-4 rounded-lg border border-border bg-secondary/40 p-3 text-xs leading-relaxed text-muted-foreground">
              <p className="font-semibold text-foreground">OpenStreetMap · API Overpass</p>
              <p className="mt-1">
                Base colaborativa aberta consultada pelo endpoint{" "}
                <span className="font-mono text-[11px] text-foreground">overpass-api.de/api/interpreter</span>. Não exige
                chave de API, cadastro ou cartão de crédito.
              </p>
              <p className="mt-2">
                {state?.integration?.last_check_at
                  ? `Última verificação em ${formatDateTime(state.integration.last_check_at)}${
                      state?.integration?.last_check_message ? ` · ${state.integration.last_check_message}` : ""
                    }`
                  : "Conexão ainda não verificada nesta instalação."}
              </p>
            </div>

            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button onClick={handleTest} disabled={testing} variant="outline" size="sm" className="h-9 shrink-0 gap-2">
                {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Globe className="h-4 w-4" />}
                Testar conexão
              </Button>
              <p className="text-[11px] text-muted-foreground">
                As consultas rodam no backend, uma por vez, em uma localidade por execução. O servidor público pode
                levar até dois minutos para responder quando está sobrecarregado.
              </p>
            </div>

            <p className="mt-3 border-t border-border pt-3 text-[11px] text-muted-foreground">
              Dados ©{" "}
              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-foreground underline"
              >
                OpenStreetMap contributors
              </a>
            </p>
          </div>

          <div className="surface p-5">
            <h2 className="font-heading text-base font-bold">Rotina de captação</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">Defina o que o agente deve buscar e com que frequência.</p>

            <div className="mt-4 flex items-center justify-between rounded-lg border border-border p-3">
              <div>
                <p className="text-sm font-semibold">Captação automática</p>
                <p className="text-[11px] text-muted-foreground">
                  {form?.enabled ? "Ativa — o agente busca leads no intervalo definido." : "Desativada."}
                </p>
              </div>
              <Switch
                checked={!!form?.enabled}
                onCheckedChange={(v) => setForm((prev) => ({ ...prev, enabled: v }))}
              />
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div>
                <Label className="text-xs">Leads por dia</Label>
                <Input
                  type="number"
                  min={1}
                  max={200}
                  value={form?.leads_per_day ?? 20}
                  onChange={(e) => setForm((prev) => ({ ...prev, leads_per_day: Number(e.target.value) }))}
                  className="mt-1 h-9"
                />
              </div>
              <div>
                <Label className="text-xs">Frequência</Label>
                <Select
                  value={String(form?.interval_minutes ?? 60)}
                  onValueChange={(v) => setForm((prev) => ({ ...prev, interval_minutes: Number(v) }))}
                >
                  <SelectTrigger className="mt-1 h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {INTERVAL_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={String(opt.value)}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Abrangência</Label>
                <Select value={form?.region} onValueChange={(v) => setForm((prev) => ({ ...prev, region: v }))}>
                  <SelectTrigger className="mt-1 h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {REGION_OPTIONS.map((r) => (
                      <SelectItem key={r} value={r}>
                        {r}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="mt-4">
              <Label className="text-xs">Segmentos de empresas</Label>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {SEGMENT_OPTIONS.map((segment) => (
                  <ChipToggle
                    key={segment}
                    active={(form?.segments || []).includes(segment)}
                    onClick={() => toggleIn("segments", segment)}
                  >
                    {segment}
                  </ChipToggle>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <Label className="text-xs">Tipos de estabelecimento</Label>
              <p className="mb-2 mt-0.5 text-[11px] text-muted-foreground">
                Filtros específicos do OpenStreetMap, combinados com os segmentos selecionados.
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {OSM_PLACE_TYPE_OPTIONS.map((type) => (
                  <ChipToggle
                    key={type}
                    active={(form?.place_types || []).includes(type)}
                    onClick={() => toggleIn("place_types", type)}
                  >
                    {type}
                  </ChipToggle>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <Label className="text-xs">Serviços a prospectar</Label>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {SERVICE_OPTIONS.map((service) => (
                  <ChipToggle
                    key={service}
                    active={(form?.services || []).includes(service)}
                    onClick={() => toggleIn("services", service)}
                  >
                    {service}
                  </ChipToggle>
                ))}
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <Label className="text-xs">Cidade e estado (opcional)</Label>
                <p className="mb-2 mt-0.5 text-[11px] text-muted-foreground">
                  Ex.: São Paulo, SP. Sem cidade, o agente alterna capitais da abrangência escolhida.
                </p>
                <TagInput
                  values={form?.cities || []}
                  onChange={(values) => setForm((prev) => ({ ...prev, cities: values }))}
                  placeholder="Ex.: São Paulo, SP"
                />
              </div>
              <div>
                <Label className="text-xs">Raio de busca (km)</Label>
                <Input
                  type="number"
                  min={1}
                  max={50}
                  value={form?.radius_km ?? 10}
                  onChange={(e) => setForm((prev) => ({ ...prev, radius_km: Number(e.target.value) }))}
                  className="mt-1 h-9"
                />
              </div>
            </div>

            <Button onClick={handleSaveConfig} disabled={savingConfig} className="mt-5 w-full gap-2 sm:w-auto">
              {savingConfig ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Salvar configuração
            </Button>
          </div>
        </div>

        <div className="space-y-4">
          <div className="surface p-5">
            <h2 className="font-heading text-base font-bold">Meta diária</h2>
            <p className="mt-1 font-heading text-3xl font-extrabold">
              {state?.capturedToday || 0}
              <span className="text-sm font-medium text-muted-foreground"> / {form?.leads_per_day || 20}</span>
            </p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-secondary">
              <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground">Leads captados hoje no total da operação.</p>

            <div className="mt-4 space-y-2 border-t border-border pt-4 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Última execução</span>
                <span className="font-medium">{formatDateTime(state?.config?.last_run_at)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Resultado</span>
                <span className="font-medium">{state?.config?.last_run_created ?? 0} lead(s)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Frequência</span>
                <span className="font-medium">
                  {INTERVAL_OPTIONS.find((o) => o.value === (state?.config?.interval_minutes || 60))?.label ||
                    `${state?.config?.interval_minutes || 60} min`}
                </span>
              </div>
            </div>
          </div>

          <div className="surface overflow-hidden">
            <div className="border-b border-border px-5 py-4">
              <h2 className="font-heading text-base font-bold">Histórico de execuções</h2>
            </div>
            {(state?.runs || []).length === 0 ? (
              <p className="px-5 py-6 text-sm text-muted-foreground">Nenhuma execução registrada.</p>
            ) : (
              <div className="max-h-[420px] divide-y divide-border overflow-y-auto">
                {state.runs.map((run) => (
                  <div key={run.id} className="px-5 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold">{formatDateTime(run.started_at)}</span>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1",
                          run.status === "success"
                            ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                            : run.status === "error"
                              ? "bg-rose-50 text-rose-700 ring-rose-200"
                              : "bg-slate-100 text-slate-600 ring-slate-200"
                        )}
                      >
                        {run.status === "success"
                          ? "Sucesso"
                          : run.status === "error"
                            ? "Erro"
                            : run.status === "not_configured"
                              ? "Sem integração"
                              : "Ignorada"}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {run.status === "success"
                        ? `${run.leads_created || 0} novo(s) · ${run.duplicates || 0} duplicado(s) · ${run.leads_found || 0} encontrados`
                        : run.error_message || "—"}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-dashed border-border p-4">
            <p className="flex items-center gap-2 text-xs font-semibold">
              <Bot className="h-4 w-4 text-primary" />
              Como funciona
            </p>
            <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
              O agente consulta a API Overpass do OpenStreetMap com os segmentos, tipos de estabelecimento, cidade e
              raio definidos. Só grava empresas reais encontradas na base, com os dados disponíveis (nome, endereço,
              telefone, site, categoria e coordenadas), e descarta duplicados por identificador do OSM, telefone,
              domínio e nome. Cada execução consulta um tipo de estabelecimento por vez, alternando entre os
              selecionados a cada hora, para manter as consultas leves no servidor público. A rotina roda
              automaticamente enquanto houver um administrador com o painel aberto e também pode ser disparada
              manualmente.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}