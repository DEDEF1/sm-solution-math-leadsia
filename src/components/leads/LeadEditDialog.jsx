import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateLeadInfo } from "@/lib/leads.functions";

const FIELDS = [
  { key: "company_name", label: "Empresa" },
  { key: "contact_name", label: "Responsável" },
  { key: "phone", label: "Telefone" },
  { key: "whatsapp", label: "WhatsApp" },
  { key: "email", label: "E-mail" },
  { key: "website", label: "Site" },
  { key: "city", label: "Cidade" },
  { key: "state", label: "Estado" },
  { key: "segment", label: "Segmento" },
  { key: "service", label: "Serviço potencial" },
];

export default function LeadEditDialog({ open, onOpenChange, lead, onSaved }) {
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && lead) {
      const next = {};
      FIELDS.forEach((f) => {
        next[f.key] = lead[f.key] || "";
      });
      setForm(next);
    }
  }, [open, lead]);

  const save = async () => {
    setSaving(true);
    try {
      const result = await updateLeadInfo({ data: { leadId: lead.id, patch: form } });
      if (result.ok) {
        toast.success(result.message);
        onOpenChange(false);
        onSaved?.();
      } else {
        toast.error(result.message);
      }
    } catch {
      toast.error("Não foi possível salvar as informações.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-heading">Editar contato</DialogTitle>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          {FIELDS.map((field) => (
            <div key={field.key} className={field.key === "company_name" ? "sm:col-span-2" : ""}>
              <Label className="text-xs">{field.label}</Label>
              <Input
                value={form[field.key] || ""}
                onChange={(e) => setForm((prev) => ({ ...prev, [field.key]: e.target.value }))}
                className="mt-1 h-9"
              />
            </div>
          ))}
        </div>
        <DialogFooter className="mt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={save} disabled={saving} className="gap-2">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Salvar alterações
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}