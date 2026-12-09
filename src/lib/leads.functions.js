import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { sr } from "@/lib/sr.server";

const STATUS_VALUES = [
  "novo",
  "primeiro_contato",
  "aguardando_resposta",
  "em_negociacao",
  "proposta_enviada",
  "convertido",
  "perdido",
  "invalido",
];

const startOfToday = () => {
  const d = new Date();
  return `${d.toISOString().slice(0, 10)}T00:00:00.000Z`;
};

const statusMap = (rows) => {
  const map = {};
  for (const row of rows || []) {
    if (row?.status) map[row.status] = row.count ?? 0;
  }
  return map;
};

export const getDashboard = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { user } = context;
    const isAdmin = user.role === "admin";

    const [available, capturedToday, myAgg, allAgg, recent] = await Promise.all([
      sr.entities.Lead.count({ is_available: true, status: { $ne: "invalido" } }),
      sr.entities.Lead.count({ captured_at: { $gte: startOfToday() } }),
      sr.entities.Lead
        .aggregate({ query: { assigned_to_id: user.id }, groupBy: "status" })
        .catch(() => ({ rows: [] })),
      isAdmin
        ? sr.entities.Lead.aggregate({ query: {}, groupBy: "status" }).catch(() => ({ rows: [] }))
        : Promise.resolve({ rows: [] }),
      sr.entities.Lead.list({ sort: "-created_date", limit: 400 }),
    ]);

    const recentLeads = Array.isArray(recent) ? recent : recent?.items || [];

    const days = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setUTCDate(d.getUTCDate() - i);
      days.push(d.toISOString().slice(0, 10));
    }
    const daily = days.map((day) => ({
      dia: day.slice(8, 10) + "/" + day.slice(5, 7),
      leads: recentLeads.filter((l) => (l.captured_at || l.created_date || "").slice(0, 10) === day).length,
    }));

    return {
      available,
      capturedToday,
      myByStatus: statusMap(myAgg?.rows),
      allByStatus: statusMap(allAgg?.rows),
      daily,
      recent: recentLeads
        .filter((l) => isAdmin || l.assigned_to_id === user.id || l.is_available)
        .slice(0, 6)
        .map((l) => ({
          id: l.id,
          company_name: l.company_name,
          segment: l.segment,
          city: l.city,
          state: l.state,
          service: l.service,
          status: l.status,
          assigned_to_name: l.assigned_to_name,
          is_available: l.is_available,
          captured_at: l.captured_at,
        })),
    };
  });

export const getAvailableCount = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const [available, today] = await Promise.all([
      sr.entities.Lead.count({ is_available: true, status: { $ne: "invalido" } }),
      sr.entities.Lead.count({ captured_at: { $gte: startOfToday() } }),
    ]);
    return { available, today };
  });

export const listAvailableLeads = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .inputValidator(
    z.object({
      search: z.string().max(120).optional(),
      segment: z.string().max(80).optional(),
      segments: z.array(z.string().max(80)).max(20).optional(),
      city: z.string().max(80).optional(),
    })
  )
  .handler(async ({ context, data }) => {
    const query = { is_available: true, status: { $ne: "invalido" } };
    if (data.segment) query.segment = data.segment;
    else if (data.segments?.length) query.segment = { $in: data.segments };
    if (data.city) query.city = data.city;
    if (data.search) query.company_name = { $regex: data.search };

    const page = await sr.entities.Lead.list({ sort: "-captured_at", limit: 100, ...query });
    return Array.isArray(page) ? page : page?.items || [];
  });

export const listMyLeads = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { user } = context;
    const page = await sr.entities.Lead.list({
      sort: "-assigned_at",
      limit: 200,
      assigned_to_id: user.id,
    });
    return Array.isArray(page) ? page : page?.items || [];
  });

export const getLeadDetail = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .inputValidator(z.object({ leadId: z.string().min(1) }))
  .handler(async ({ context, data }) => {
    const { user } = context;
    const lead = await sr.entities.Lead.get(data.leadId).catch(() => null);
    if (!lead) return { ok: false, message: "Lead não encontrado." };

    const isAdmin = user.role === "admin";
    const isMine = lead.assigned_to_id === user.id;
    if (!isAdmin && !isMine && !lead.is_available) {
      return { ok: false, message: "Você não tem acesso a este contato." };
    }

    const activityPage = await sr.entities.LeadActivity.list({
      sort: "-created_date",
      limit: 60,
      lead_id: lead.id,
    });
    const activities = Array.isArray(activityPage) ? activityPage : activityPage?.items || [];

    return { ok: true, lead, activities, isMine, isAdmin };
  });

export const claimLead = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .inputValidator(z.object({ leadId: z.string().min(1) }))
  .handler(async ({ context, data }) => {
    const { user } = context;
    const lead = await sr.entities.Lead.get(data.leadId).catch(() => null);
    if (!lead) return { ok: false, message: "Lead não encontrado." };
    if (lead.assigned_to_id && lead.assigned_to_id !== user.id) {
      return {
        ok: false,
        message: `Este contato já foi assumido por ${lead.assigned_to_name || "outro funcionário"}.`,
      };
    }
    if (lead.assigned_to_id === user.id) {
      return { ok: true, message: "Este contato já está com você.", lead };
    }

    const now = new Date().toISOString();
    const name = user.full_name || user.email;

    await sr.entities.Lead.updateMany(
      { id: data.leadId, is_available: true },
      {
        $set: {
          is_available: false,
          assigned_to_id: user.id,
          assigned_to_name: name,
          assigned_at: now,
          status: lead.status || "novo",
        },
      }
    );

    const after = await sr.entities.Lead.get(data.leadId);
    if (after.assigned_to_id !== user.id) {
      return {
        ok: false,
        message: `Este contato já foi assumido por ${after.assigned_to_name || "outro funcionário"}.`,
      };
    }

    await sr.entities.LeadClaim.create({
      lead_id: lead.id,
      lead_company: lead.company_name,
      user_id: user.id,
      user_name: name,
      claimed_at: now,
      active: true,
    });

    await sr.entities.LeadActivity.create({
      lead_id: lead.id,
      lead_company: lead.company_name,
      lead_owner_id: user.id,
      actor_id: user.id,
      actor_name: name,
      type: "assumido",
      message: `${name} assumiu este contato.`,
    });

    await sr.entities.ActivityLog.create({
      action: "Lead assumido",
      details: `${name} assumiu o lead ${lead.company_name}.`,
      actor_id: user.id,
      actor_name: name,
      entity_type: "Lead",
      entity_id: lead.id,
    });

    return { ok: true, message: "Lead reservado para você.", lead: after };
  });

export const releaseLead = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .inputValidator(z.object({ leadId: z.string().min(1) }))
  .handler(async ({ context, data }) => {
    const { user } = context;
    const lead = await sr.entities.Lead.get(data.leadId).catch(() => null);
    if (!lead) return { ok: false, message: "Lead não encontrado." };
    if (user.role !== "admin" && lead.assigned_to_id !== user.id) {
      return { ok: false, message: "Apenas o responsável ou um administrador pode liberar este lead." };
    }
    if (lead.status === "invalido") {
      return { ok: false, message: "Contatos inválidos não voltam para a fila da equipe." };
    }

    const name = user.full_name || user.email;
    const now = new Date().toISOString();

    await sr.entities.Lead.update(data.leadId, {
      is_available: true,
      assigned_to_id: "",
      assigned_to_name: "",
      assigned_at: null,
      status: "novo",
    });

    const claims = await sr.entities.LeadClaim.list({ sort: "-claimed_at", limit: 20, lead_id: lead.id });
    const claimList = Array.isArray(claims) ? claims : claims?.items || [];
    const activeClaim = claimList.find((c) => c.active);
    if (activeClaim) {
      await sr.entities.LeadClaim.update(activeClaim.id, { active: false, released_at: now });
    }

    await sr.entities.LeadActivity.create({
      lead_id: lead.id,
      lead_company: lead.company_name,
      lead_owner_id: "",
      actor_id: user.id,
      actor_name: name,
      type: "liberado",
      message: `${name} liberou o contato para a equipe.`,
    });

    return { ok: true, message: "Lead devolvido para a fila da equipe." };
  });

export const updateLeadStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .inputValidator(
    z.object({
      leadId: z.string().min(1),
      status: z.enum(STATUS_VALUES),
      invalidReason: z.string().max(400).optional(),
    })
  )
  .handler(async ({ context, data }) => {
    const { user } = context;
    const lead = await sr.entities.Lead.get(data.leadId).catch(() => null);
    if (!lead) return { ok: false, message: "Lead não encontrado." };
    if (user.role !== "admin" && lead.assigned_to_id !== user.id) {
      return { ok: false, message: "Você não pode alterar este contato." };
    }
    if (data.status === "invalido" && !data.invalidReason?.trim()) {
      return { ok: false, message: "Informe o motivo para marcar o contato como inválido." };
    }

    const name = user.full_name || user.email;
    const now = new Date().toISOString();
    const patch = { status: data.status };
    if (data.status === "invalido") {
      patch.invalid_reason = data.invalidReason.trim();
      patch.is_available = false;
    }
    if (["primeiro_contato", "aguardando_resposta", "em_negociacao", "proposta_enviada"].includes(data.status)) {
      patch.last_contact_at = now;
    }

    await sr.entities.Lead.update(data.leadId, patch);

    await sr.entities.LeadActivity.create({
      lead_id: lead.id,
      lead_company: lead.company_name,
      lead_owner_id: lead.assigned_to_id || "",
      actor_id: user.id,
      actor_name: name,
      type: data.status === "invalido" ? "invalido" : "status",
      message:
        data.status === "invalido"
          ? `${name} marcou o contato como inválido: ${data.invalidReason.trim()}`
          : `${name} atualizou o status para "${data.status}".`,
      status_from: lead.status,
      status_to: data.status,
    });

    return { ok: true, message: "Status atualizado." };
  });

export const addLeadNote = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .inputValidator(z.object({ leadId: z.string().min(1), message: z.string().min(1).max(2000) }))
  .handler(async ({ context, data }) => {
    const { user } = context;
    const lead = await sr.entities.Lead.get(data.leadId).catch(() => null);
    if (!lead) return { ok: false, message: "Lead não encontrado." };
    if (user.role !== "admin" && lead.assigned_to_id !== user.id) {
      return { ok: false, message: "Você não pode registrar observações neste contato." };
    }

    const name = user.full_name || user.email;
    await sr.entities.LeadActivity.create({
      lead_id: lead.id,
      lead_company: lead.company_name,
      lead_owner_id: lead.assigned_to_id || "",
      actor_id: user.id,
      actor_name: name,
      type: "observacao",
      message: data.message,
    });
    return { ok: true, message: "Observação registrada." };
  });

export const updateLeadInfo = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .inputValidator(
    z.object({
      leadId: z.string().min(1),
      patch: z.object({
        company_name: z.string().max(200).optional(),
        contact_name: z.string().max(200).optional(),
        phone: z.string().max(40).optional(),
        whatsapp: z.string().max(40).optional(),
        email: z.string().max(200).optional(),
        website: z.string().max(300).optional(),
        city: z.string().max(120).optional(),
        state: z.string().max(60).optional(),
        segment: z.string().max(120).optional(),
        service: z.string().max(160).optional(),
        follow_up_at: z.string().max(40).optional(),
      }),
    })
  )
  .handler(async ({ context, data }) => {
    const { user } = context;
    const lead = await sr.entities.Lead.get(data.leadId).catch(() => null);
    if (!lead) return { ok: false, message: "Lead não encontrado." };
    if (user.role !== "admin" && lead.assigned_to_id !== user.id) {
      return { ok: false, message: "Você não pode editar este contato." };
    }

    const name = user.full_name || user.email;
    const patch = {};
    for (const [key, value] of Object.entries(data.patch)) {
      if (value !== undefined) patch[key] = value;
    }
    if (Object.keys(patch).length === 0) return { ok: true, message: "Nada para atualizar." };

    await sr.entities.Lead.update(data.leadId, patch);
    await sr.entities.LeadActivity.create({
      lead_id: lead.id,
      lead_company: lead.company_name,
      lead_owner_id: lead.assigned_to_id || "",
      actor_id: user.id,
      actor_name: name,
      type: patch.follow_up_at ? "retorno" : "edicao",
      message: patch.follow_up_at
        ? `${name} agendou retorno para ${patch.follow_up_at}.`
        : `${name} atualizou as informações do contato.`,
    });
    return { ok: true, message: "Contato atualizado." };
  });