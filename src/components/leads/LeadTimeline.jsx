import { formatDateTime } from "@/lib/constants";

const TYPE_LABEL = {
  capturado: "Captação",
  assumido: "Reserva",
  status: "Status",
  observacao: "Observação",
  liberado: "Liberação",
  invalido: "Contato inválido",
  retorno: "Retorno",
  edicao: "Edição",
};

const TYPE_COLOR = {
  capturado: "bg-sky-500",
  assumido: "bg-primary",
  status: "bg-violet-500",
  observacao: "bg-slate-400",
  liberado: "bg-amber-500",
  invalido: "bg-rose-500",
  retorno: "bg-orange-500",
  edicao: "bg-slate-400",
};

export default function LeadTimeline({ activities = [] }) {
  if (activities.length === 0) {
    return (
      <div className="surface p-5">
        <h2 className="font-heading text-base font-bold">Histórico</h2>
        <p className="mt-3 text-sm text-muted-foreground">Nenhum registro ainda.</p>
      </div>
    );
  }

  return (
    <div className="surface p-5">
      <h2 className="font-heading text-base font-bold">Histórico do contato</h2>
      <ol className="mt-4 space-y-4">
        {activities.map((activity) => (
          <li key={activity.id} className="relative pl-5">
            <span
              className={`absolute left-0 top-1.5 h-2 w-2 rounded-full ${TYPE_COLOR[activity.type] || "bg-slate-400"}`}
            />
            <span className="absolute left-[3.5px] top-4 h-[calc(100%-4px)] w-px bg-border last:hidden" />
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                {TYPE_LABEL[activity.type] || activity.type}
              </span>
              <span className="text-[11px] text-muted-foreground">{formatDateTime(activity.created_date)}</span>
            </div>
            <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-foreground">{activity.message}</p>
            {activity.actor_name && <p className="mt-0.5 text-[11px] text-muted-foreground">{activity.actor_name}</p>}
          </li>
        ))}
      </ol>
    </div>
  );
}