// Data layer that replaces the old Base44 SDK (`sr.entities.*`) with Lovable Cloud tables.
// Server-only: uses the admin client, so every caller must check the user first.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { generateText } from "@/lib/ai.server";

const TABLES = {
  Lead: "leads",
  LeadActivity: "lead_activities",
  LeadClaim: "lead_claims",
  LeadTask: "lead_tasks",
  ActivityLog: "activity_logs",
  AgentConfig: "agent_configs",
  AgentRun: "agent_runs",
  IntegrationConfig: "integration_configs",
  SupportConversation: "support_conversations",
  SupportMessage: "support_messages",
};

const OPTION_KEYS = new Set(["sort", "limit", "skip"]);

const quote = (v) => `"${String(v).replace(/"/g, '\\"')}"`;

function applyFilters(q, query = {}) {
  for (const [key, value] of Object.entries(query)) {
    if (OPTION_KEYS.has(key) || value === undefined) continue;
    if (key === "$or") {
      const parts = value.flatMap((cond) =>
        Object.entries(cond).map(([k, v]) => `${k}.eq.${quote(v)}`)
      );
      if (parts.length) q = q.or(parts.join(","));
      continue;
    }
    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      if ("$ne" in value) q = q.neq(key, value.$ne);
      if ("$gte" in value) q = q.gte(key, value.$gte);
      if ("$lte" in value) q = q.lte(key, value.$lte);
      if ("$in" in value) q = q.in(key, value.$in);
      if ("$regex" in value) q = q.ilike(key, `%${String(value.$regex).replace(/[%_]/g, "")}%`);
      continue;
    }
    q = value === null ? q.is(key, null) : q.eq(key, value);
  }
  return q;
}

function applyOptions(q, { sort, limit, skip } = {}) {
  if (sort) {
    const desc = sort.startsWith("-");
    q = q.order(desc ? sort.slice(1) : sort, { ascending: !desc, nullsFirst: false });
  }
  if (limit) q = q.range(skip || 0, (skip || 0) + limit - 1);
  return q;
}

const unwrap = ({ data, error }) => {
  if (error) throw Object.assign(new Error(error.message), { status: 500 });
  return data;
};

function entity(table) {
  const from = () => supabaseAdmin.from(table);
  return {
    async list(opts = {}) {
      return unwrap(await applyOptions(applyFilters(from().select("*"), opts), opts));
    },
    async filter(query = {}, opts = {}) {
      return unwrap(await applyOptions(applyFilters(from().select("*"), query), opts));
    },
    async get(id) {
      const row = unwrap(await from().select("*").eq("id", id).maybeSingle());
      if (!row) throw Object.assign(new Error("Not found"), { status: 404 });
      return row;
    },
    async create(data) {
      return unwrap(await from().insert(data).select("*").single());
    },
    async update(id, patch) {
      return unwrap(
        await from().update({ ...patch, updated_date: new Date().toISOString() }).eq("id", id).select("*").single()
      );
    },
    async updateMany(query, { $set }) {
      return unwrap(
        await applyFilters(from().update({ ...$set, updated_date: new Date().toISOString() }), query).select("id")
      );
    },
    async delete(id) {
      unwrap(await from().delete().eq("id", id));
      return { ok: true };
    },
    async count(query = {}) {
      const { count, error } = await applyFilters(from().select("id", { count: "exact", head: true }), query);
      if (error) throw new Error(error.message);
      return count || 0;
    },
    async aggregate({ query = {}, groupBy }) {
      const rows = unwrap(await applyFilters(from().select(groupBy), query).limit(10000));
      const counts = new Map();
      for (const r of rows) counts.set(r[groupBy], (counts.get(r[groupBy]) || 0) + 1);
      return { rows: [...counts].map(([k, count]) => ({ [groupBy]: k, count })) };
    },
  };
}

const User = {
  async list() {
    const profiles = unwrap(await supabaseAdmin.from("profiles").select("*"));
    const roles = unwrap(await supabaseAdmin.from("user_roles").select("user_id, role"));
    const admins = new Set(roles.filter((r) => r.role === "admin").map((r) => r.user_id));
    return profiles.map((p) => ({ ...p, role: admins.has(p.id) ? "admin" : "user" }));
  },
  async update(id, { role }) {
    unwrap(await supabaseAdmin.from("user_roles").delete().eq("user_id", id));
    unwrap(await supabaseAdmin.from("user_roles").insert({ user_id: id, role }));
    return { ok: true };
  },
};

export const sr = {
  entities: { ...Object.fromEntries(Object.entries(TABLES).map(([k, t]) => [k, entity(t)])), User },
  integrations: { Core: { InvokeLLM: ({ prompt }) => generateText(prompt) } },
};

/** Loads the signed-in caller as `{ id, email, full_name, role, created_date }`. */
export async function loadUser(userId) {
  const profile = unwrap(await supabaseAdmin.from("profiles").select("*").eq("id", userId).maybeSingle());
  const roles = unwrap(await supabaseAdmin.from("user_roles").select("role").eq("user_id", userId));
  if (!profile) return null;
  return { ...profile, role: roles.some((r) => r.role === "admin") ? "admin" : "user" };
}
