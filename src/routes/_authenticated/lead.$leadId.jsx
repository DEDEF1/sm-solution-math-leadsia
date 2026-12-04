import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  RotateCcw,
  Trash2,
  Loader2,
  Info,
  Send,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/PageHeader";
import StatusBadge from "@/components/StatusBadge";
import WhatsAppDialog from "@/components/WhatsAppDialog";
import LeadStatusPanel from "@/components/leads/LeadStatusPanel";
import LeadTimeline from "@/components/leads/LeadTimeline";
import LeadEditDialog from "@/components/leads/LeadEditDialog";
import LeadCrmPanel from "@/components/leads/LeadCrmPanel";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { addLeadNote, claimLead, getLeadDetail, releaseLead } from "@/lib/leads.functions";
import { deleteLead } from "@/lib/admin.functions";
import { formatDate, formatDateTime, formatPhone } from "@/lib/constants";

export const Route = createFileRoute("/_authenticated/lead/$leadId")({
  head: () => ({ meta: [{ title: "Detalhes do lead · SM Solution Math Leads" }] }),
  component: LeadDetailPage,
});

function InfoRow({ icon: Icon, label, value, href }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-secondary text-muted-foreground">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
        {href ? (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="block truncate text-sm font-medium text-primary hover:underline"
          >
            {value}
          </a>
        ) : (
          <p className="break-words text-sm font-medium">{value || "—"}</p>
        )}
      </div>
    </div>
  );
}

function LeadDetailPage() {
  const { leadId } = Route.useParams();
  const navigate = useNavigate();
  const [state, setState] = useState({ loading: true, ok: false });
  const [waOpen, setWaOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [note, setNote] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [confirm, setConfirm] = useState(null);

  const load = useCallback(async () => {
    const result = await getLeadDetail({ data: { leadId } });
    setState({ loading: false, ...result });
  }, [leadId]);

  useEffect(() => {
    load().catch(() => setState({ loading: false, ok: false, message: "Não foi possível carregar o lead." }));
  }, [load]);

  const lead = state.lead;
  const canEdit = state.isMine || state.isAdmin;

  const handleClaim = async () => {
    setClaiming(true);
    try {
      const result = await claimLead({ data: { leadId } });
      if (result.ok) {
        toast.success(result.message);
        load();
      } else {
        toast.error(result.message);
      }
    } finally {
      setClaiming(false);
    }
  };

  const handleNote = async () => {
    if (!note.trim()) return;
    setSavingNote(true);
    try {
      const result = await addLeadNote({ data: { leadId, message: note.trim() } });
      if (result.ok) {
        toast.success(result.message);
        setNote("");
        load();
      } else {
        toast.error(result.message);
      }
    } finally {
      setSavingNote(false);
    }
  };

  const handleRelease = async () => {
    const result = await releaseLead({ data: { leadId } });
    setConfirm(null);
    if (result.ok) {
      toast.success(result.message);
      load();
    } else {
      toast.error(result.message);
    }
  };

  const handleDelete = async () => {
    const result = await deleteLead({ data: { leadId } });
    setConfirm(null);
    if (result.ok) {
      toast.success(result.message);
      navigate({ to: "/meus-leads" });
    } else {
      toast.error(result.message);
    }
  };

  if (state.loading) {
    return (
      <div className="surface flex h-64 items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!state.ok || !lead) {
    return (
      <div className="surface flex flex-col items-center justify-center px-6 py-16 text-center">
        <p className="font-heading text-base font-bold">Lead não disponível</p>
        <p className="mt-1 text-sm text-muted-foreground">{state.message || "Você não tem acesso a este contato."}</p>
        <Button asChild variant="outline" size="sm" className="mt-4">
          <Link to="/leads">Voltar para leads</Link>
        </Button>
      </div>
    );
  }

  return (
    <div>
      <button
        onClick={() => navigate({ to: state.isMine ? "/meus-leads" : "/leads" })}
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Voltar
      </button>

      <PageHeader
        eyebrow={lead.segment || "Lead"}
        title={lead.company_name}
        subtitle={
          lead.is_available
            ? "Contato disponível na fila da equipe."
            : `Reservado para ${lead.assigned_to_name || "funcionário"} em ${formatDateTime(lead.assigned_at)}.`
        }
        actions={
          <>
            <StatusBadge status={lead.status} className="mr-1 hidden sm:inline-flex" />
            {lead.is_available && !state.isMine && (
              <Button size="sm" onClick={handleClaim} disabled={claiming} className="gap-2">
                {claiming ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserCheck className="h-4 w-4" />}
                Assumir Lead
              </Button>
            )}
            <Button
              size="sm"
              className="gap-2 bg-emerald-600 hover:bg-emerald-700"
              disabled={!lead.whatsapp && !lead.phone}
              onClick={() => setWaOpen(true)}
            >
              <MessageCircle className="h-4 w-4" />
              Abrir WhatsApp
            </Button>
            {canEdit && (
              <Button variant="outline" size="sm" onClick={() => setEditOpen(true)} className="gap-2">
                <Pencil className="h-4 w-4" />
                Editar
              </Button>
            )}
            {canEdit && lead.status !== "invalido" && (
              <Button variant="outline" size="sm" onClick={() => setConfirm("release")} className="gap-2">
                <RotateCcw className="h-4 w-4" />
                Liberar
              </Button>
            )}
            {state.isAdmin && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirm("delete")}
                className="gap-2 text-destructive hover:bg-destructive/5"
              >
                <Trash2 className="h-4 w-4" />
                Excluir
              </Button>
            )}
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="surface p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-heading text-base font-bold">Dados do contato</h2>
              <StatusBadge status={lead.status} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <InfoRow icon={Building2} label="Responsável" value={lead.contact_name} />
              <InfoRow icon={Phone} label="Telefone" value={lead.phone ? formatPhone(lead.phone) : ""} />
              <InfoRow icon={MessageCircle} label="WhatsApp" value={lead.whatsapp ? formatPhone(lead.whatsapp) : ""} />
              <InfoRow icon={Mail} label="E-mail" value={lead.email} href={lead.email ? `mailto:${lead.email}` : null} />
              <InfoRow
                icon={Globe}
                label="Site"
                value={lead.website}
                href={lead.website ? (lead.website.startsWith("http") ? lead.website : `https://${lead.website}`) : null}
              />
              <InfoRow
                icon={MapPin}
                label="Localização"
                value={[lead.city, lead.state].filter(Boolean).join(", ")}
              />
              <InfoRow icon={CalendarDays} label="Captado em" value={formatDate(lead.captured_at)} />
              <InfoRow icon={Building2} label="Serviço potencial" value={lead.service} />
            </div>

            {lead.reason && (
              <div className="mt-4 flex gap-2.5 rounded-lg border border-primary/15 bg-primary/[0.04] p-3">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-primary">Por que é uma oportunidade</p>
                  <p className="mt-1 text-sm leading-relaxed text-foreground">{lead.reason}</p>
                </div>
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
              <span>Fonte: {lead.source || "—"}</span>
              {lead.source_url && (
                <a href={lead.source_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                  Ver origem
                </a>
              )}
              {lead.invalid_reason && <span className="text-rose-600">Motivo inválido: {lead.invalid_reason}</span>}
            </div>
          </div>

          {canEdit && (
            <div className="surface p-5">
              <h2 className="font-heading text-base font-bold">Registrar observação</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">Resumo da conversa, objeções e próximos passos.</p>
              <Textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                placeholder="Ex.: conversei com o responsável, pediu uma proposta para a próxima semana."
                className="mt-3 resize-none text-sm"
              />
              <Button onClick={handleNote} disabled={savingNote || !note.trim()} size="sm" className="mt-3 gap-2">
                {savingNote ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Registrar
              </Button>
            </div>
          )}

          <LeadTimeline activities={state.activities} />
        </div>

        <div className="space-y-4">
          {!lead.is_available && (
            <LeadCrmPanel key={lead.id} lead={lead} canEdit={canEdit} onUpdated={load} />
          )}
          {canEdit ? (
            <LeadStatusPanel lead={lead} onUpdated={load} />
          ) : (
            <div className="surface p-5">
              <h2 className="font-heading text-base font-bold">Contato reservado</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Este lead está com {lead.assigned_to_name || "outro funcionário"}. Somente o responsável ou um
                administrador pode alterar o andamento.
              </p>
            </div>
          )}

          <div className="surface p-5">
            <h2 className="font-heading text-base font-bold">Reserva</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Responsável</dt>
                <dd className="text-right font-medium">{lead.assigned_to_name || "Disponível"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Assumido em</dt>
                <dd className="text-right font-medium">{formatDateTime(lead.assigned_at)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Último contato</dt>
                <dd className="text-right font-medium">{formatDateTime(lead.last_contact_at)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Retorno</dt>
                <dd className="text-right font-medium">{formatDate(lead.follow_up_at)}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      <WhatsAppDialog open={waOpen} onOpenChange={setWaOpen} lead={lead} />
      <LeadEditDialog open={editOpen} onOpenChange={setEditOpen} lead={lead} onSaved={load} />

      <Dialog open={!!confirm} onOpenChange={(v) => !v && setConfirm(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading">
              {confirm === "delete" ? "Excluir lead" : "Liberar lead para a equipe"}
            </DialogTitle>
            <DialogDescription>
              {confirm === "delete"
                ? "O contato será removido permanentemente do sistema."
                : "O contato volta para a fila de Leads Disponíveis e o status retorna para Novo."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(null)}>
              Cancelar
            </Button>
            <Button
              variant={confirm === "delete" ? "destructive" : "default"}
              onClick={confirm === "delete" ? handleDelete : handleRelease}
            >
              Confirmar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}