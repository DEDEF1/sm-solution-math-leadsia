import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { sr } from "@/lib/sr.server";
import { PIPELINE_STATUSES, canManageLead, dealTotals } from "@/lib/crm-rules";

const nameOf = (user) => user.full_name || user.email;

async function myLeads(user, extra = {}) {
  const query = { is_available: false, sort: "-updated_date", limit: 500, ...extra };
  if (user.role !== "admin") query.assigned_to_id = user.id;
  return sr.entities.Lead.list(query);
}

export const getPipeline = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const leads = await myLeads(context.user, { status: { $in: PIPELINE_STATUSES } });
    return leads.map((l) => ({
      id: l.id,
      company_name: l.company_name,
      city: l.city,
      segment: l.segment,
      status: l.status,
      deal_value: Number(l.deal_value) || 0,
      assigned_to_name: l.assigned_to_name,
      follow_up_at: l.follow_up_at,
    }));
  });

export const moveLeadStage = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .inputValidator(z.object({ leadId: z.string().min(1), status: z.enum(PIPELINE_STATUSES) }))
  .handler(async ({ context, data }) => {
    const { user } = context;
    const lead = await sr.entities.Lead.get(data.leadId).catch(() => null);
    if (!canManageLead(user, lead)) return { ok: false, message: "Você não pode mover este contato." };
    if (lead.status === data.status) return { ok: true };
    const patch = { status: data.status };
    if (data.status !== "novo" && data.status !== "convertido" && data.status !== "perdido") {
      patch.last_contact_at = new Date().toISOString();
    }
    await sr.entities.Lead.update(lead.id, patch);
    await sr.entities.LeadActivity.create({
      lead_id: lead.id,
      lead_company: lead.company_name,
      lead_owner_id: lead.assigned_to_id || "",
      actor_id: user.id,
      actor_name: nameOf(user),
      type: "status",
      message: `${nameOf(user)} moveu o contato no funil para "${data.status}".`,
      status_from: lead.status,
      status_to: data.status,
    });
    return { ok: true, message: "Etapa atualizada." };
  });

export const updateDealValues = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .inputValidator(
    z.object({
      leadId: z.string().min(1),
      deal_value: z.number().min(0).max(1e10).optional(),
      contract_value: z.number().min(0).max(1e10).optional(),
    })
  )
  .handler(async ({ context, data }) => {
    const lead = await sr.entities.Lead.get(data.leadId).catch(() => null);
    if (!canManageLead(context.user, lead)) return { ok: false, message: "Você não pode editar este contato." };
    const patch = {};
    if (data.deal_value !== undefined) patch.deal_value = data.deal_value;
    if (data.contract_value !== undefined) patch.contract_value = data.contract_value;
    await sr.entities.Lead.update(lead.id, patch);
    return { ok: true, message: "Valores salvos." };
  });

export const listClients = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const leads = await myLeads(context.user, { status: "convertido" });
    return leads.map((l) => ({
      id: l.id,
      company_name: l.company_name,
      contact_name: l.contact_name,
      phone: l.phone,
      whatsapp: l.whatsapp,
      email: l.email,
      city: l.city,
      state: l.state,
      service: l.service,
      assigned_to_name: l.assigned_to_name,
      contract_value: Number(l.contract_value) || Number(l.deal_value) || 0,
      updated_date: l.updated_date,
    }));
  });

export const getCrmSummary = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { user } = context;
    const leads = await myLeads(user);
    const taskQuery = { done: false };
    if (user.role !== "admin") taskQuery.owner_id = user.id;
    const openTasks = await sr.entities.LeadTask.count(taskQuery);
    const overdueTasks = await sr.entities.LeadTask.count({ ...taskQuery, due_at: { $lte: new Date().toISOString() } });
    return { ...dealTotals(leads), openTasks, overdueTasks };
  });

export const listTasks = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .inputValidator(z.object({ leadId: z.string().optional() }).optional())
  .handler(async ({ context, data }) => {
    const { user } = context;
    const query = { sort: "due_at", limit: 300 };
    if (data?.leadId) query.lead_id = data.leadId;
    if (user.role !== "admin") query.owner_id = user.id;
    return sr.entities.LeadTask.list(query);
  });

export const createTask = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .inputValidator(
    z.object({
      title: z.string().trim().min(2).max(200),
      due_at: z.string().max(40).optional(),
      leadId: z.string().optional(),
    })
  )
  .handler(async ({ context, data }) => {
    const { user } = context;
    let lead = null;
    if (data.leadId) {
      lead = await sr.entities.Lead.get(data.leadId).catch(() => null);
      if (!canManageLead(user, lead)) return { ok: false, message: "Você não pode criar tarefas neste contato." };
    }
    const task = await sr.entities.LeadTask.create({
      created_by_id: user.id,
      title: data.title,
      due_at: data.due_at ? new Date(data.due_at).toISOString() : null,
      lead_id: lead?.id || null,
      lead_company: lead?.company_name || "",
      owner_id: user.id,
      owner_name: nameOf(user),
    });
    return { ok: true, message: "Tarefa criada.", task };
  });

export const setTaskDone = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .inputValidator(z.object({ taskId: z.string().min(1), done: z.boolean() }))
  .handler(async ({ context, data }) => {
    const task = await sr.entities.LeadTask.get(data.taskId).catch(() => null);
    if (!task || (task.owner_id !== context.user.id && context.user.role !== "admin")) {
      return { ok: false, message: "Tarefa não encontrada." };
    }
    await sr.entities.LeadTask.update(task.id, { done: data.done, done_at: data.done ? new Date().toISOString() : null });
    return { ok: true };
  });

export const deleteTask = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .inputValidator(z.object({ taskId: z.string().min(1) }))
  .handler(async ({ context, data }) => {
    const task = await sr.entities.LeadTask.get(data.taskId).catch(() => null);
    if (!task || (task.owner_id !== context.user.id && context.user.role !== "admin")) {
      return { ok: false, message: "Tarefa não encontrada." };
    }
    await sr.entities.LeadTask.delete(task.id);
    return { ok: true, message: "Tarefa excluída." };
  });
