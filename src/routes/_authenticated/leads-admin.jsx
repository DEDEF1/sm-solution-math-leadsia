import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2, Plus, Search, Trash2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/PageHeader";
import StatusBadge from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { createLeadManually, deleteLead, listAllLeads } from "@/lib/admin.functions";
import { useAuth } from "@/lib/AuthContext";
import { formatDate, formatPhone } from "@/lib/constants";

export const Route = createFileRoute("/_authenticated/leads-admin")({
  head: () => ({ meta: [{ title: "Todos os leads · SM Solution Math Leads" }] }),
  component: AdminLeadsPage,
});

const EMPTY_FORM = {
  company_name: "",
  contact_name: "",
  phone: "",
  email: "",
  website: "",
  city: "",
  state: "",
  segment: "",
  service: "",
  reason: "",
};

function AdminLeadsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    const rows = await listAllLeads({ data: { search: search.trim() || undefined } });
    setLeads(rows || []);
    setLoading(false);
  }, [search]);

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    const timer = setTimeout(() => {
      load().catch(() => setLoading(false));
    }, 250);
    return () => clearTimeout(timer);
  }, [isAdmin, load]);

  const handleCreate = async () => {
    if (form.company_name.trim().length < 2) {
      toast.error("Informe o nome da empresa.");
      return;
    }
    setSaving(true);
    try {
      const result = await createLeadManually({ data: form });
      toast.success(result.message);
      setOpen(false);
      setForm(EMPTY_FORM);
      await load();
    } catch {
      toast.error("Não foi possível cadastrar o lead.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    const result = await deleteLead({ data: { leadId: toDelete.id } });
    setToDelete(null);
    if (result.ok) {
      toast.success(result.message);
      await load();
    } else {
      toast.error(result.message);
    }
  };

  if (!isAdmin) {
    return (
      <div className="surface flex flex-col items-center justify-center px-6 py-16 text-center">
        <p className="font-heading text-base font-bold">Área restrita</p>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          O gerenciamento completo de leads é exclusivo do administrador.
        </p>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Administração"
        title="Todos os leads"
        subtitle="Base completa de contatos, com responsável e status de cada oportunidade."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => load()} className="gap-2">
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Atualizar
            </Button>
            <Button size="sm" onClick={() => setOpen(true)} className="gap-2">
              <Plus className="h-4 w-4" />
              Novo lead
            </Button>
          </>
        }
      />

      <div className="surface mb-4 p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por empresa..."
            className="h-9 pl-9"
          />
        </div>
      </div>

      {loading ? (
        <div className="surface space-y-3 p-5">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-12 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      ) : leads.length === 0 ? (
        <div className="surface px-6 py-16 text-center">
          <p className="font-heading text-base font-bold">Nenhum lead encontrado</p>
          <p className="mt-1 text-sm text-muted-foreground">Cadastre um contato ou ajuste a busca.</p>
        </div>
      ) : (
        <div className="surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/50 text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-5 py-2.5 text-left font-semibold">Empresa</th>
                  <th className="px-5 py-2.5 text-left font-semibold">Telefone</th>
                  <th className="px-5 py-2.5 text-left font-semibold">Responsável</th>
                  <th className="px-5 py-2.5 text-left font-semibold">Status</th>
                  <th className="px-5 py-2.5 text-left font-semibold">Captado</th>
                  <th className="px-5 py-2.5 text-right font-semibold">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {leads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-secondary/40">
                    <td className="px-5 py-3">
                      <Link
                        to="/lead/$leadId"
                        params={{ leadId: lead.id }}
                        className="font-semibold hover:text-primary"
                      >
                        {lead.company_name}
                      </Link>
                      <p className="text-[11px] text-muted-foreground">
                        {[lead.segment, lead.city && `${lead.city}${lead.state ? `, ${lead.state}` : ""}`]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </td>
                    <td className="px-5 py-3 text-xs text-muted-foreground">
                      {lead.phone ? formatPhone(lead.phone) : "—"}
                    </td>
                    <td className="px-5 py-3 text-xs">{lead.assigned_to_name || "Disponível"}</td>
                    <td className="px-5 py-3">
                      <StatusBadge status={lead.status} />
                    </td>
                    <td className="px-5 py-3 text-xs text-muted-foreground">{formatDate(lead.captured_at)}</td>
                    <td className="px-5 py-3 text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setToDelete(lead)}
                        className="text-muted-foreground hover:text-destructive"
                        title="Excluir lead"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-heading">Novo lead</DialogTitle>
            <DialogDescription>Cadastre manualmente um contato obtido fora do agente de IA.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { key: "company_name", label: "Empresa *" },
              { key: "contact_name", label: "Responsável" },
              { key: "phone", label: "Telefone" },
              { key: "email", label: "E-mail" },
              { key: "website", label: "Site" },
              { key: "city", label: "Cidade" },
              { key: "state", label: "Estado" },
              { key: "segment", label: "Segmento" },
              { key: "service", label: "Serviço potencial" },
            ].map((field) => (
              <div key={field.key}>
                <Label className="text-xs">{field.label}</Label>
                <Input
                  value={form[field.key]}
                  onChange={(e) => setForm((prev) => ({ ...prev, [field.key]: e.target.value }))}
                  className="mt-1 h-9"
                />
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleCreate} disabled={saving} className="gap-2">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Cadastrar lead
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!toDelete} onOpenChange={(v) => !v && setToDelete(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading">Excluir lead</DialogTitle>
            <DialogDescription>
              {toDelete?.company_name} será removido permanentemente, junto com o histórico de contato.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setToDelete(null)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Excluir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}