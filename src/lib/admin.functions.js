import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { sr } from "@/lib/sr.server";

const requireAdmin = (user) => {
  if (user?.role !== "admin") throw Object.assign(new Error("Acesso restrito a administradores"), { status: 403 });
};

export const listEmployees = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    requireAdmin(context.user);
    const users = await sr.entities.User.list();
    const rows = Array.isArray(users) ? users : users?.items || [];
    return rows
      .map((u) => ({
        id: u.id,
        full_name: u.full_name || "",
        email: u.email || "",
        role: u.role || "user",
        created_date: u.created_date,
      }))
      .sort((a, b) => (a.full_name || a.email).localeCompare(b.full_name || b.email));
  });

export const inviteEmployee = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .inputValidator(z.object({ email: z.string().email(), role: z.enum(["user", "admin"]) }))
  .handler(async ({ context, data }) => {
    requireAdmin(context.user);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: invited, error } = await supabaseAdmin.auth.admin.inviteUserByEmail(data.email);
    if (error) return { ok: false, message: error.message };
    if (data.role === "admin" && invited?.user) await sr.entities.User.update(invited.user.id, { role: "admin" });
    await sr.entities.ActivityLog.create({
      action: "Funcionário convidado",
      details: `${data.email} convidado como ${data.role === "admin" ? "administrador" : "funcionário"}.`,
      actor_id: context.user.id,
      actor_name: context.user.full_name || context.user.email,
      entity_type: "User",
    });
    return { ok: true, message: "Convite enviado para o e-mail informado." };
  });

export const updateEmployeeRole = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .inputValidator(z.object({ userId: z.string().min(1), role: z.enum(["user", "admin"]) }))
  .handler(async ({ context, data }) => {
    requireAdmin(context.user);
    if (data.userId === context.user.id) {
      return { ok: false, message: "Você não pode alterar o próprio nível de acesso." };
    }
    await sr.entities.User.update(data.userId, { role: data.role });
    await sr.entities.ActivityLog.create({
      action: "Permissão alterada",
      details: `Nível de acesso definido como ${data.role === "admin" ? "administrador" : "funcionário"}.`,
      actor_id: context.user.id,
      actor_name: context.user.full_name || context.user.email,
      entity_type: "User",
      entity_id: data.userId,
    });
    return { ok: true, message: "Permissão atualizada." };
  });

export const listActivities = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    requireAdmin(context.user);
    const page = await sr.entities.ActivityLog.list({ sort: "-created_date", limit: 120 });
    return Array.isArray(page) ? page : page?.items || [];
  });

export const listAllLeads = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .inputValidator(z.object({ search: z.string().max(120).optional() }).optional())
  .handler(async ({ context, data }) => {
    requireAdmin(context.user);
    const query = {};
    if (data?.search) query.company_name = { $regex: data.search };
    const page = await sr.entities.Lead.list({ sort: "-created_date", limit: 200, ...query });
    return Array.isArray(page) ? page : page?.items || [];
  });

export const createLeadManually = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .inputValidator(
    z.object({
      company_name: z.string().min(2).max(200),
      contact_name: z.string().max(200).optional(),
      phone: z.string().max(40).optional(),
      email: z.string().max(200).optional(),
      website: z.string().max(300).optional(),
      city: z.string().max(120).optional(),
      state: z.string().max(60).optional(),
      segment: z.string().max(120).optional(),
      service: z.string().max(160).optional(),
      reason: z.string().max(600).optional(),
    })
  )
  .handler(async ({ context, data }) => {
    requireAdmin(context.user);
    const lead = await sr.entities.Lead.create({
      ...data,
      whatsapp: (data.phone || "").replace(/\D/g, ""),
      source: "Cadastro manual",
      captured_at: new Date().toISOString(),
      status: "novo",
      is_available: true,
    });
    await sr.entities.LeadActivity.create({
      lead_id: lead.id,
      lead_company: lead.company_name,
      actor_id: context.user.id,
      actor_name: context.user.full_name || context.user.email,
      type: "capturado",
      message: "Lead cadastrado manualmente por um administrador.",
    });
    return { ok: true, message: "Lead cadastrado.", lead };
  });

export const deleteLead = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .inputValidator(z.object({ leadId: z.string().min(1) }))
  .handler(async ({ context, data }) => {
    requireAdmin(context.user);
    const lead = await sr.entities.Lead.get(data.leadId).catch(() => null);
    if (!lead) return { ok: false, message: "Lead não encontrado." };
    await sr.entities.Lead.delete(data.leadId);
    await sr.entities.ActivityLog.create({
      action: "Lead excluído",
      details: `Lead ${lead.company_name} removido.`,
      actor_id: context.user.id,
      actor_name: context.user.full_name || context.user.email,
      entity_type: "Lead",
      entity_id: data.leadId,
    });
    return { ok: true, message: "Lead excluído." };
  });

export const getReports = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    requireAdmin(context.user);

    const [statusAgg, employeeAgg, recentPage, total] = await Promise.all([
      sr.entities.Lead.aggregate({ query: {}, groupBy: "status" }).catch(() => ({ rows: [] })),
      sr.entities.Lead.aggregate({ query: {}, groupBy: "assigned_to_name" }).catch(() => ({ rows: [] })),
      sr.entities.Lead.list({ sort: "-captured_at", limit: 1000 }),
      sr.entities.Lead.count({}),
    ]);

    const leads = Array.isArray(recentPage) ? recentPage : recentPage?.items || [];

    const days = [];
    for (let i = 13; i >= 0; i -= 1) {
      const d = new Date();
      d.setUTCDate(d.getUTCDate() - i);
      days.push(d.toISOString().slice(0, 10));
    }
    const daily = days.map((day) => ({
      dia: `${day.slice(8, 10)}/${day.slice(5, 7)}`,
      leads: leads.filter((l) => (l.captured_at || "").slice(0, 10) === day).length,
    }));

    const statusRows = (statusAgg?.rows || []).map((r) => ({ status: r.status, count: r.count || 0 }));
    const byStatus = {};
    for (const row of statusRows) byStatus[row.status] = row.count;

    const employees = (employeeAgg?.rows || [])
      .filter((r) => r.assigned_to_name)
      .map((r) => {
        const owned = leads.filter((l) => l.assigned_to_name === r.assigned_to_name);
        return {
          name: r.assigned_to_name,
          total: r.count || 0,
          converted: owned.filter((l) => l.status === "convertido").length,
          invalid: owned.filter((l) => l.status === "invalido").length,
          contacted: owned.filter((l) =>
            ["primeiro_contato", "aguardando_resposta", "em_negociacao", "proposta_enviada", "convertido"].includes(
              l.status
            )
          ).length,
        };
      })
      .sort((a, b) => b.total - a.total);

    const converted = byStatus.convertido || 0;
    const lost = byStatus.perdido || 0;
    const invalid = byStatus.invalido || 0;
    const closed = converted + lost + invalid;

    return {
      total,
      byStatus,
      employees,
      daily,
      conversionRate: closed > 0 ? Math.round((converted / closed) * 100) : 0,
      invalidCount: invalid,
      convertedCount: converted,
      clients: leads
        .filter((l) => l.status === "convertido")
        .slice(0, 20)
        .map((l) => ({
          id: l.id,
          company_name: l.company_name,
          assigned_to_name: l.assigned_to_name,
          city: l.city,
          service: l.service,
        })),
    };
  });