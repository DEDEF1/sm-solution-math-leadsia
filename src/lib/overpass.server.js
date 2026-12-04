// Integração com a API aberta Overpass, do OpenStreetMap.
// Sem chave de API, cadastro ou cartão de crédito. Toda consulta acontece no backend.
import { BR_CITIES, OSM_CATEGORY_KEYS, OSM_TAG_LABELS } from "@/lib/osm-tags";

export const OVERPASS_ENDPOINT = "https://overpass-api.de/api/interpreter";
// Espelhos oficiais consultados apenas quando o endpoint principal está indisponível.
const OVERPASS_MIRRORS = [
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];
const NOMINATIM_ENDPOINT = "https://nominatim.openstreetmap.org/search";
const USER_AGENT = "LeadsAI/1.0 (agente de prospeccao comercial)";
const MAX_RADIUS_KM = 50;
// O servidor público do Overpass enfileira consultas quando está sobrecarregado:
// esperar mais é o que garante a resposta, em vez de repetir rápido e falhar.
const QUERY_TIMEOUT_MS = 90000;
const MIRROR_TIMEOUT_MS = 40000;

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const geocodeCache = new Map();

function normalizeCityQuery(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  return /brasil|brazil/i.test(raw) ? raw : `${raw}, Brasil`;
}

/** Converte "São Paulo, SP" em coordenadas via Nominatim (OpenStreetMap). */
export async function geocodeCity(value) {
  const query = normalizeCityQuery(value);
  if (!query) return null;
  const cacheKey = query.toLowerCase();
  if (geocodeCache.has(cacheKey)) return geocodeCache.get(cacheKey);

  const url = `${NOMINATIM_ENDPOINT}?q=${encodeURIComponent(query)}&format=json&limit=1&countrycodes=br&addressdetails=1`;
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, "Accept-Language": "pt-BR" },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    throw new Error(`Não foi possível localizar "${value}" no OpenStreetMap (HTTP ${res.status}).`);
  }
  const rows = await res.json().catch(() => []);
  const hit = Array.isArray(rows) ? rows[0] : null;
  const result = hit
    ? {
        lat: Number(hit.lat),
        lon: Number(hit.lon),
        city: hit.address?.city || hit.address?.town || hit.address?.municipality || hit.name || "",
        state: hit.address?.state || "",
      }
    : null;
  geocodeCache.set(cacheKey, result);
  return result;
}

/** Monta a consulta Overpass QL com os filtros selecionados. */
export function buildOverpassQuery({ tags, lat, lon, radiusKm, limit }) {
  const radius = Math.round(Math.min(Math.max(Number(radiusKm) || 10, 1), MAX_RADIUS_KM) * 1000);
  const position = `${lat.toFixed(5)},${lon.toFixed(5)}`;
  const filters = tags
    .map(([key, value]) => `  nwr["${key}"="${value}"]["name"](around:${radius},${position});`)
    .join("\n");
  return `[out:json][timeout:90];\n(\n${filters}\n);\nout center ${Math.min(Math.max(limit, 1), 100)};`;
}

/**
 * Executa a consulta Overpass QL por POST (formato aceito pela API, sem chave).
 * O endpoint principal tem prioridade e espera a fila do servidor; os espelhos
 * oficiais só entram se ele falhar. Nenhuma consulta dispara em paralelo.
 */
export async function fetchOverpass(query, { allowMirrors = true } = {}) {
  const attempts = [
    { endpoint: OVERPASS_ENDPOINT, timeoutMs: QUERY_TIMEOUT_MS, tries: 2 },
    ...(allowMirrors
      ? OVERPASS_MIRRORS.map((endpoint) => ({ endpoint, timeoutMs: MIRROR_TIMEOUT_MS, tries: 1 }))
      : []),
  ];
  let lastError = null;

  for (const { endpoint, timeoutMs, tries } of attempts) {
    for (let attempt = 0; attempt < tries; attempt += 1) {
      const started = Date.now();
      let res;
      try {
        res = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            Accept: "application/json",
            "User-Agent": USER_AGENT,
          },
          body: `data=${encodeURIComponent(query)}`,
          signal: AbortSignal.timeout(timeoutMs),
        });
      } catch (error) {
        const timedOut = error?.name === "TimeoutError" || /abort/i.test(String(error?.message || ""));
        lastError = new Error(
          timedOut
            ? "O OpenStreetMap demorou mais que o esperado para responder (servidor sobrecarregado). Tente novamente em alguns minutos."
            : "Não foi possível conectar ao OpenStreetMap. Verifique a disponibilidade do serviço e tente novamente."
        );
        // Tempo esgotado significa fila longa no servidor: insistir não ajuda.
        if (timedOut) break;
        await sleep(1500);
        continue;
      }

      if (!res.ok) {
        const body = await res.text().catch(() => "");
        const detail = body.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 160);
        lastError = new Error(`O OpenStreetMap respondeu HTTP ${res.status}${detail ? `: ${detail}` : "."}`);
        // Recusa imediata (servidor lotado) merece nova tentativa; demora longa não.
        if (Date.now() - started > 15000) break;
        await sleep(1500);
        continue;
      }

      const text = await res.text();
      let json;
      try {
        json = JSON.parse(text);
      } catch {
        lastError = new Error("O OpenStreetMap retornou uma resposta que não é JSON válido. Tente novamente mais tarde.");
        break;
      }
      return Array.isArray(json.elements) ? json.elements : [];
    }
  }

  throw lastError || new Error("Não foi possível consultar o OpenStreetMap agora.");
}

/** Cidades a consultar na execução: as informadas ou uma seleção rotativa por região. */
export function pickCities(config, max = 2) {
  const explicit = (config.cities || []).map((c) => String(c).trim()).filter(Boolean);
  if (explicit.length > 0) return explicit.slice(0, max);

  const region = config.region || "Todo o Brasil";
  let pool = region === "Todo o Brasil" ? BR_CITIES : BR_CITIES.filter((c) => c.region === region);
  if (pool.length === 0) pool = BR_CITIES;

  const offset = Math.floor(Date.now() / 3600000) % pool.length;
  return Array.from({ length: Math.min(max, pool.length) }, (_, i) => {
    const city = pool[(offset + i) % pool.length];
    return `${city.city}, ${city.uf}`;
  });
}

function categoryLabel(tags) {
  for (const key of OSM_CATEGORY_KEYS) {
    const value = tags[key];
    if (!value) continue;
    const label = OSM_TAG_LABELS[`${key}=${value}`];
    if (label) return label;
    return `${value.replace(/_/g, " ")}`.replace(/^./, (c) => c.toUpperCase());
  }
  return "Estabelecimento";
}

function buildReason({ website, phone }) {
  const facts = [];
  facts.push(website ? "possui site informado no OpenStreetMap" : "não possui site informado no OpenStreetMap");
  facts.push(phone ? "telefone comercial público" : "sem telefone publicado no OpenStreetMap");
  return `Oportunidade identificada: ${facts.join(", ")} — cadastro público no OpenStreetMap com dados de localização.`;
}

/** Converte um elemento do OpenStreetMap em um lead, sem inventar dados ausentes. */
export function mapElement(element, { geo, config }) {
  const tags = element.tags || {};
  const companyName = (tags.name || tags["name:pt"] || "").trim();
  if (!companyName) return null;

  const website = tags.website || tags["contact:website"] || "";
  let domain = "";
  if (website) {
    try {
      domain = new URL(website.startsWith("http") ? website : `https://${website}`).hostname.replace(/^www\./, "");
    } catch {
      domain = "";
    }
  }

  const phone = tags.phone || tags["contact:phone"] || tags.mobile || tags["contact:mobile"] || "";
  const email = tags.email || tags["contact:email"] || "";
  const street = [tags["addr:street"], tags["addr:housenumber"]].filter(Boolean).join(", ");
  const district = tags["addr:suburb"] || tags["addr:district"] || "";
  const city = tags["addr:city"] || geo?.city || "";
  const state = tags["addr:state"] || geo?.state || "";
  const address = [street, district, city, state].filter(Boolean).join(" · ");
  const lat = element.lat ?? element.center?.lat ?? null;
  const lon = element.lon ?? element.center?.lon ?? null;
  const osmId = `${element.type}/${element.id}`;

  return {
    company_name: companyName,
    contact_name: "",
    phone,
    whatsapp: phone.replace(/\D/g, ""),
    email,
    website,
    domain,
    address,
    city,
    state,
    latitude: typeof lat === "number" ? Number(lat.toFixed(6)) : undefined,
    longitude: typeof lon === "number" ? Number(lon.toFixed(6)) : undefined,
    segment: categoryLabel(tags),
    service: (config.services || [])[0] || "",
    source: "OpenStreetMap",
    source_url: `https://www.openstreetmap.org/${osmId}`,
    external_id: osmId,
    reason: buildReason({ website, phone }),
    captured_at: new Date().toISOString(),
    status: "novo",
    is_available: true,
  };
}