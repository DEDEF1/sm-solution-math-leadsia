import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { sr } from "@/lib/sr.server";
import { OSM_TAG_LABELS, tagsForSelection } from "@/lib/osm-tags";
import { buildOverpassQuery, fetchOverpass, geocodeCity, mapElement, pickCities, sleep } from "@/lib/overpass.server";

const PROVIDER = "openstreetmap";
const MAX_QUERIES_PER_RUN = 1;
const DELAY_BETWEEN_QUERIES_MS = 1500;

const DEFAULT_CONFIG = {
  enabled: false,
  leads_per_day: 20,
  interval_minutes: 60,
  region: "Todo o Brasil",
  segments: ["Clínicas e consultórios", "Comércio e varejo", "Prestadores de serviços"],
  place_types: [],
  cities: [],
  radius_km: 10,
  services: ["Criação de sites profissionais", "Automação de processos"],
};

const startOfToday = () => `${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`;

// Evita consultas simultâneas ao Overpass disparadas pela mesma instância.
let running = false;

// Consultas com poucos filtros são as que o servidor público consegue entregar.
// Os tipos de estabelecimento giram a cada hora para cobrir todos os segmentos.
const MAX_TAGS_PER_QUERY = 1;

function pickTags(tags, size = MAX_TAGS_PER_QUERY) {
  if (tags.length <= size) return tags;
  const offset = Math.floor(Date.now() / 3600000) % tags.length;
  return Array.from({ length: size }, (_, i) => tags[(offset + i) % tags.length]);
}

async function getConfigRecord(sr) {
  const page = await sr.entities.AgentConfig.list({ sort: "-created_date", limit: 1 });
  const rows = Array.isArray(page) ? page : page?.items || [];
  if (rows[0]) return rows[0];
  return sr.entities.AgentConfig.create(DEFAULT_CONFIG);
}

async function getIntegrationRecord(sr) {
  const page = await sr.entities.IntegrationConfig.list({ sort: "-created_date", limit: 1 });
  const rows = Array.isArray(page) ? page : page?.items || [];
  return rows[0] || null;
}

async function saveIntegrationStatus(sr, user, status, message) {
  const integration = await getIntegrationRecord(sr);
  const payload = {
    provider: PROVIDER,
    last_check_at: new Date().toISOString(),
    last_check_status: status,
    last_check_message: message,
    updated_by_name: user.full_name || user.email,
  };
  if (integration) await sr.entities.IntegrationConfig.update(integration.id, payload);
  else await sr.entities.IntegrationConfig.create(payload);
}

/** Evita duplicados por identificador do OSM, telefone, domínio e nome da empresa. */
async function isDuplicate(sr, candidate) {
  const or = [];
  if (candidate.external_id) or.push({ external_id: candidate.external_id });
  if (candidate.phone) or.push({ phone: candidate.phone });
  if (candidate.whatsapp) or.push({ whatsapp: candidate.whatsapp });
  if (candidate.domain) or.push({ domain: candidate.domain });
  if (candidate.company_name) or.push({ company_name: candidate.company_name });
  if (or.length === 0) return false;
  const page = await sr.entities.Lead.filter({ $or: or }, { limit: 5 });
  const rows = Array.isArray(page) ? page : page?.items || [];
  return rows.length > 0;
}

async function runAgent(sr, user, trigger, force) {
  const config = await getConfigRecord(sr);
  const startedAt = new Date().toISOString();

  const finish = async ({ notice = "", ...payload }) => {
    const run = await sr.entities.AgentRun.create({
      started_at: startedAt,
      finished_at: new Date().toISOString(),
      provider: PROVIDER,
      trigger,
      ...payload,
    });
    await sr.entities.AgentConfig.update(config.id, {
      last_run_at: startedAt,
      last_run_status: payload.status,
      last_run_message: notice || payload.error_message || `${payload.leads_created || 0} lead(s) novo(s) captado(s).`,
      last_run_created: payload.leads_created || 0,
    });
    return { ok: payload.status === "success", run, notice, ...payload };
  };

  if (!config.enabled && !force) {
    return finish({
      status: "skipped",
      leads_found: 0,
      leads_created: 0,
      duplicates: 0,
      queries: [],
      error_message: "Captação automática desativada.",
    });
  }

  const createdToday = await sr.entities.Lead.count({ captured_at: { $gte: startOfToday() } });
  const remaining = Math.max(0, (config.leads_per_day || 20) - createdToday);
  if (remaining === 0) {
    return finish({
      status: "skipped",
      leads_found: 0,
      leads_created: 0,
      duplicates: 0,
      queries: [],
      error_message: "Limite diário de leads já atingido.",
    });
  }

  const availableTags = tagsForSelection(config.segments, config.place_types);
  if (availableTags.length === 0) {
    return finish({
      status: "skipped",
      leads_found: 0,
      leads_created: 0,
      duplicates: 0,
      queries: [],
      error_message: "Selecione ao menos um segmento ou tipo de estabelecimento para o agente buscar.",
    });
  }

  const cities = pickCities(config, MAX_QUERIES_PER_RUN);
  if (cities.length === 0) {
    return finish({
      status: "skipped",
      leads_found: 0,
      leads_created: 0,
      duplicates: 0,
      queries: [],
      error_message: "Informe ao menos uma cidade ou região para o agente buscar.",
    });
  }

  if (running) {
    return finish({
      status: "skipped",
      leads_found: 0,
      leads_created: 0,
      duplicates: 0,
      queries: [],
      error_message: "Já existe uma captação em andamento. Aguarde a conclusão.",
    });
  }

  const tags = pickTags(availableTags);
  const queries = [];
  const warnings = [];
  let found = 0;
  let created = 0;
  let duplicates = 0;

  running = true;
  try {
    for (let i = 0; i < cities.length; i += 1) {
      if (created >= remaining) break;
      const cityLabel = cities[i];
      if (i > 0) await sleep(DELAY_BETWEEN_QUERIES_MS);

      let geo = null;
      try {
        geo = await geocodeCity(cityLabel);
      } catch (error) {
        warnings.push(error?.message || `Não foi possível localizar "${cityLabel}".`);
        continue;
      }
      if (!geo) {
        warnings.push(`Localidade "${cityLabel}" não encontrada no OpenStreetMap.`);
        continue;
      }

      const query = buildOverpassQuery({
        tags,
        lat: geo.lat,
        lon: geo.lon,
        radiusKm: config.radius_km,
        limit: Math.min(80, Math.max(20, remaining * 3)),
      });

      let elements = [];
      try {
        elements = await fetchOverpass(query);
      } catch (error) {
        warnings.push(error?.message || "Falha ao consultar o OpenStreetMap.");
        continue;
      }

      const labels = tags.map(([key, value]) => OSM_TAG_LABELS[`${key}=${value}`] || `${key}=${value}`).join(" + ");
      queries.push(`${labels || "Empresas"} · ${geo.city || cityLabel} (${config.radius_km || 10} km)`);
      found += elements.length;

      for (const element of elements) {
        if (created >= remaining) break;
        const candidate = mapElement(element, { geo, config });
        if (!candidate) continue;
        if (await isDuplicate(sr, candidate)) {
          duplicates += 1;
          continue;
        }
        await sr.entities.Lead.create(candidate);
        created += 1;
      }
    }
  } catch (error) {
    return finish({
      status: "error",
      leads_found: found,
      leads_created: created,
      duplicates,
      queries,
      error_message: error?.message || "Erro inesperado na captação.",
    });
  } finally {
    running = false;
  }

  if (queries.length === 0) {
    return finish({
      status: "error",
      leads_found: 0,
      leads_created: 0,
      duplicates,
      queries,
      error_message: warnings[0] || "Não foi possível consultar o OpenStreetMap agora.",
    });
  }

  if (created > 0) {
    await sr.entities.ActivityLog.create({
      action: "Captação automática",
      details: `Agente captou ${created} lead(s) novo(s) no OpenStreetMap.`,
      actor_name: "Agente de IA",
      entity_type: "AgentRun",
    });
  }

  const baseNotice =
    created > 0
      ? ""
      : found === 0
        ? "Nenhuma empresa encontrada no OpenStreetMap com os filtros atuais. Ajuste cidade, raio ou segmentos."
        : "Nenhum lead novo: as empresas encontradas já estavam cadastradas.";
  const notice = [baseNotice, ...warnings].filter(Boolean).join(" · ");

  return finish({
    status: "success",
    leads_found: found,
    leads_created: created,
    duplicates,
    queries,
    notice,
    error_message: "",
  });
}

export const getAgentState = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { user } = context;
    if (user.role !== "admin") throw Object.assign(new Error("Acesso restrito"), { status: 403 });
    const config = await getConfigRecord(sr);
    const integration = await getIntegrationRecord(sr);
    const runsPage = await sr.entities.AgentRun.list({ sort: "-started_at", limit: 25 });
    const runs = Array.isArray(runsPage) ? runsPage : runsPage?.items || [];

    return {
      config,
      integration: {
        provider: PROVIDER,
        last_check_at: integration?.last_check_at || null,
        last_check_status: integration?.last_check_status || "",
        last_check_message: integration?.last_check_message || "",
      },
      runs,
      capturedToday: await sr.entities.Lead.count({ captured_at: { $gte: startOfToday() } }),
    };
  });

export const saveAgentConfig = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .inputValidator(
    z.object({
      enabled: z.boolean(),
      leads_per_day: z.number().min(1).max(200),
      interval_minutes: z.number().min(15).max(10080),
      region: z.string().max(80),
      segments: z.array(z.string().max(120)).max(30),
      place_types: z.array(z.string().max(120)).max(30),
      cities: z.array(z.string().max(120)).max(30),
      radius_km: z.number().min(1).max(50),
      services: z.array(z.string().max(160)).max(30),
    })
  )
  .handler(async ({ context, data }) => {
    const { user } = context;
    if (user.role !== "admin") throw Object.assign(new Error("Acesso restrito"), { status: 403 });
    const config = await getConfigRecord(sr);
    await sr.entities.AgentConfig.update(config.id, data);
    await sr.entities.ActivityLog.create({
      action: "Configuração do agente",
      details: `Agente ${data.enabled ? "ativado" : "desativado"} · meta de ${data.leads_per_day} leads/dia · ${data.region} · raio de ${data.radius_km} km`,
      actor_id: user.id,
      actor_name: user.full_name || user.email,
      entity_type: "AgentConfig",
      entity_id: config.id,
    });
    return { ok: true, message: "Configuração do agente salva." };
  });

export const testIntegration = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { user } = context;
    if (user.role !== "admin") throw Object.assign(new Error("Acesso restrito"), { status: 403 });
    const query = buildOverpassQuery({
      tags: [["amenity", "pharmacy"]],
      lat: -23.5505,
      lon: -46.6333,
      radiusKm: 3,
      limit: 5,
    });
    try {
      const elements = await fetchOverpass(query);
      const message = `Consulta de teste retornou ${elements.length} estabelecimento(s).`;
      await saveIntegrationStatus(sr, user, "ok", message);
      return { ok: true, message: `Conexão com o OpenStreetMap validada. ${message}` };
    } catch (error) {
      const message = error?.message || "Falha ao consultar o OpenStreetMap.";
      await saveIntegrationStatus(sr, user, "error", message);
      return { ok: false, message };
    }
  });

export const runAgentNow = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { user } = context;
    if (user.role !== "admin") throw Object.assign(new Error("Acesso restrito"), { status: 403 });
    const result = await runAgent(sr, user, "manual", true);
    return {
      ok: result.status === "success",
      status: result.status,
      leads_created: result.leads_created || 0,
      duplicates: result.duplicates || 0,
      message:
        result.status === "success"
          ? result.leads_created > 0
            ? `Execução concluída: ${result.leads_created} lead(s) novo(s), ${result.duplicates || 0} duplicado(s) ignorado(s).${
                result.notice ? ` ${result.notice}` : ""
              }`
            : result.notice || "Execução concluída: nenhum lead novo."
          : result.error_message || "A execução não pôde ser concluída.",
    };
  });

export const agentTick = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { user } = context;
    if (user.role !== "admin") return { ran: false };
    const config = await getConfigRecord(sr);
    if (!config.enabled) return { ran: false };
    const interval = (config.interval_minutes || 60) * 60 * 1000;
    const last = config.last_run_at ? new Date(config.last_run_at).getTime() : 0;
    if (Date.now() - last < interval) return { ran: false };
    const result = await runAgent(sr, user, "automatico", false);
    return { ran: true, status: result.status, leads_created: result.leads_created || 0 };
  });