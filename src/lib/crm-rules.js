// CRM rules shared by the server functions and their tests.
export const PIPELINE_STATUSES = [
  "novo",
  "primeiro_contato",
  "aguardando_resposta",
  "em_negociacao",
  "proposta_enviada",
  "convertido",
  "perdido",
];

export const OPEN_DEAL_STATUSES = ["primeiro_contato", "aguardando_resposta", "em_negociacao", "proposta_enviada"];

/** Only the lead's owner or an admin may change it. */
export function canManageLead(user, lead) {
  return !!user && !!lead && (user.role === "admin" || lead.assigned_to_id === user.id);
}

/** Totals for the dashboard: value still being negotiated and value already won. */
export function dealTotals(leads) {
  let open = 0;
  let openCount = 0;
  let won = 0;
  let wonCount = 0;
  for (const l of leads || []) {
    if (OPEN_DEAL_STATUSES.includes(l.status)) {
      open += Number(l.deal_value) || 0;
      openCount += 1;
    } else if (l.status === "convertido") {
      won += Number(l.contract_value) || Number(l.deal_value) || 0;
      wonCount += 1;
    }
  }
  return { open, openCount, won, wonCount };
}

export function formatMoney(value) {
  return (Number(value) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/** A task is overdue when it is open and its due time has passed. */
export function isOverdue(task, now = new Date()) {
  return !task.done && !!task.due_at && new Date(task.due_at).getTime() < now.getTime();
}
