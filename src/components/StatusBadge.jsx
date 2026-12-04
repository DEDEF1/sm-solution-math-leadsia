import { cn } from "@/lib/utils";

export const LEAD_STATUS = {
  novo: { label: "Novo", className: "bg-sky-50 text-sky-700 ring-sky-200" },
  primeiro_contato: { label: "Primeiro contato", className: "bg-violet-50 text-violet-700 ring-violet-200" },
  aguardando_resposta: { label: "Aguardando resposta", className: "bg-amber-50 text-amber-700 ring-amber-200" },
  em_negociacao: { label: "Em negociação", className: "bg-orange-50 text-orange-700 ring-orange-200" },
  proposta_enviada: { label: "Proposta enviada", className: "bg-indigo-50 text-indigo-700 ring-indigo-200" },
  convertido: { label: "Convertido", className: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  perdido: { label: "Perdido", className: "bg-rose-50 text-rose-700 ring-rose-200" },
  invalido: { label: "Contato inválido", className: "bg-slate-100 text-slate-600 ring-slate-200" },
};

export const STATUS_ORDER = [
  "novo",
  "primeiro_contato",
  "aguardando_resposta",
  "em_negociacao",
  "proposta_enviada",
  "convertido",
  "perdido",
  "invalido",
];

export default function StatusBadge({ status, className }) {
  const meta = LEAD_STATUS[status] || { label: status || "—", className: "bg-slate-100 text-slate-600 ring-slate-200" };
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1",
        meta.className,
        className
      )}
    >
      {meta.label}
    </span>
  );
}