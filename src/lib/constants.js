export const SERVICE_OPTIONS = [
  "Criação de sites profissionais",
  "Desenvolvimento de sistemas empresariais",
  "CRM e ERP",
  "Automação de processos",
  "Integrações entre sistemas",
  "Desenvolvimento de software sob medida",
  "Soluções para pequenas e médias empresas",
];

export const SEGMENT_OPTIONS = [
  "Clínicas e consultórios",
  "Restaurantes e food service",
  "Comércio e varejo",
  "Indústria",
  "Logística e transportes",
  "Construção civil",
  "Imobiliárias",
  "Advocacia",
  "Contabilidade",
  "Salões de beleza e estética",
  "Academias",
  "Educação",
  "Oficinas e automotivo",
  "Prestadores de serviços",
  "Agronegócio",
  "Tecnologia",
];

export const REGION_OPTIONS = [
  "Todo o Brasil",
  "Sudeste",
  "Sul",
  "Nordeste",
  "Centro-Oeste",
  "Norte",
];

export const DEFAULT_WHATSAPP_MESSAGE =
  "Olá! Tudo bem? Gostaria de apresentar nossas soluções e conversar sobre algumas possibilidades para o seu negócio. Podemos falar?";

export const INTERVAL_OPTIONS = [
  { value: 30, label: "A cada 30 minutos" },
  { value: 60, label: "A cada 1 hora" },
  { value: 180, label: "A cada 3 horas" },
  { value: 720, label: "A cada 12 horas" },
  { value: 1440, label: "Uma vez por dia" },
];

export function onlyDigits(value) {
  return (value || "").replace(/\D/g, "");
}

export function formatPhone(value) {
  const digits = onlyDigits(value);
  if (!digits) return "—";
  if (digits.startsWith("55") && digits.length >= 12) {
    const ddd = digits.slice(2, 4);
    const rest = digits.slice(4);
    if (rest.length === 9) return `+55 (${ddd}) ${rest.slice(0, 5)}-${rest.slice(5)}`;
    if (rest.length === 8) return `+55 (${ddd}) ${rest.slice(0, 4)}-${rest.slice(4)}`;
    return `+${digits}`;
  }
  return `+${digits}`;
}

export function whatsappLink(phone, message) {
  const digits = onlyDigits(phone);
  if (!digits) return null;
  const withCountry = digits.startsWith("55") ? digits : `55${digits}`;
  const base = `https://wa.me/${withCountry}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function formatDate(value, opts) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("pt-BR", opts || { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function formatDateTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}