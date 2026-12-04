import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LEAD_STATUS, STATUS_ORDER } from "@/components/StatusBadge";
import { updateLeadInfo, updateLeadStatus } from "@/lib/leads.functions";

export default function LeadStatusPanel({ lead, onUpdated }) {
  const [status, setStatus] = useState(lead.status || "novo");
  const [invalidReason, setInvalidReason] = useState(lead.invalid_reason || "");
  const [followUp, setFollowUp] = useState(lead.follow_up_at ? lead.follow_up_at.slice(0, 10) : "");
  const [savingStatus, setSavingStatus] = useState(false);
  const [savingFollowUp, setSavingFollowUp] = useState(false);

  useEffect(() => {
    setStatus(lead.status || "novo");
    setInvalidReason(lead.invalid_reason || "");
    setFollowUp(lead.follow_up_at ? lead.follow_up_at.slice(0, 10) : "");
  }, [lead.id, lead.status, lead.invalid_reason, lead.follow_up_at]);

  const saveStatus = async () => {
    if (status === "invalido" && !invalidReason.trim()) {
      toast.error("Informe o motivo para marcar o contato como inválido.");
      return;
    }
    setSavingStatus(true);
    try {
      const result = await updateLeadStatus({
        data: { leadId: lead.id, status, invalidReason: invalidReason.trim() || undefined },
      });
      if (result.ok) {
        toast.success(result.message);
        onUpdated?.();
      } else {
        toast.error(result.message);
      }
    } catch {
      toast.error("Não foi possível atualizar o status.");
    } finally {
      setSavingStatus(false);
    }
  };

  const saveFollowUp = async () => {
    setSavingFollowUp(true);
    try {
      const result = await updateLeadInfo({ data: { leadId: lead.id, patch: { follow_up_at: followUp } } });
      if (result.ok) {
        toast.success(followUp ? "Retorno agendado." : "Agendamento removido.");
        onUpdated?.();
      } else {
        toast.error(result.message);
      }
    } catch {
      toast.error("Não foi possível salvar o retorno.");
    } finally {
      setSavingFollowUp(false);
    }
  };

  return (
    <div className="surface p-5">
      <h2 className="font-heading text-base font-bold">Andamento do contato</h2>
      <p className="mt-0.5 text-xs text-muted-foreground">Atualize o status conforme a conversa avança.</p>

      <div className="mt-4 space-y-2">
        <Label>Status</Label>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_ORDER.map((s) => (
              <SelectItem key={s} value={s}>
                {LEAD_STATUS[s].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {status === "invalido" && (
        <div className="mt-3 space-y-2">
          <Label>Motivo da invalidação</Label>
          <Textarea
            value={invalidReason}
            onChange={(e) => setInvalidReason(e.target.value)}
            placeholder="Ex.: número não existe, empresa encerrou as atividades..."
            rows={2}
            className="resize-none text-sm"
          />
          <p className="text-[11px] text-muted-foreground">
            Contatos inválidos saem da fila e nunca são distribuídos novamente.
          </p>
        </div>
      )}

      <Button onClick={saveStatus} disabled={savingStatus} size="sm" className="mt-3 w-full gap-2">
        {savingStatus ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        Salvar status
      </Button>

      <div className="mt-5 border-t border-border pt-4">
        <Label>Agendar retorno</Label>
        <div className="mt-2 flex gap-2">
          <Input type="date" value={followUp} onChange={(e) => setFollowUp(e.target.value)} className="h-9" />
          <Button variant="outline" size="sm" onClick={saveFollowUp} disabled={savingFollowUp} className="h-9 shrink-0">
            {savingFollowUp ? <Loader2 className="h-4 w-4 animate-spin" /> : "Salvar"}
          </Button>
        </div>
      </div>
    </div>
  );
}