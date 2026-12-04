import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import TaskList from "@/components/TaskList";
import { updateDealValues } from "@/lib/crm.functions";

export default function LeadCrmPanel({ lead, canEdit, onUpdated }) {
  const [deal, setDeal] = useState(String(Number(lead.deal_value) || ""));
  const [contract, setContract] = useState(String(Number(lead.contract_value) || ""));
  const [saving, setSaving] = useState(false);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    const result = await updateDealValues({
      data: { leadId: lead.id, deal_value: Number(deal) || 0, contract_value: Number(contract) || 0 },
    }).catch(() => ({ ok: false }));
    setSaving(false);
    if (!result.ok) return toast.error(result.message || "Não foi possível salvar.");
    toast.success("Valores salvos.");
    onUpdated?.();
  }

  return (
    <>
      <div className="surface p-5">
        <h2 className="font-heading text-base font-bold">Negociação</h2>
        <form onSubmit={save} className="mt-3 space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="deal-value">Valor estimado (R$)</Label>
            <Input id="deal-value" type="number" min="0" step="0.01" value={deal} onChange={(e) => setDeal(e.target.value)} disabled={!canEdit} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="contract-value">Valor do contrato fechado (R$)</Label>
            <Input id="contract-value" type="number" min="0" step="0.01" value={contract} onChange={(e) => setContract(e.target.value)} disabled={!canEdit} />
          </div>
          {canEdit && (
            <Button type="submit" disabled={saving} className="w-full">
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Salvar valores
            </Button>
          )}
        </form>
      </div>
      <div className="surface p-5">
        <h2 className="mb-3 font-heading text-base font-bold">Tarefas deste lead</h2>
        <TaskList leadId={lead.id} canEdit={canEdit} />
      </div>
    </>
  );
}
