import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { MessageCircle, ExternalLink } from "lucide-react";
import { DEFAULT_WHATSAPP_MESSAGE, formatPhone, whatsappLink } from "@/lib/constants";

export default function WhatsAppDialog({ open, onOpenChange, lead }) {
  const [message, setMessage] = useState(DEFAULT_WHATSAPP_MESSAGE);

  useEffect(() => {
    if (open) setMessage(DEFAULT_WHATSAPP_MESSAGE);
  }, [open, lead?.id]);

  const phone = lead?.whatsapp || lead?.phone;
  const link = whatsappLink(phone, message);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-heading">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <MessageCircle className="h-4 w-4" />
            </span>
            Abrir WhatsApp
          </DialogTitle>
          <DialogDescription>
            {lead?.company_name} · {formatPhone(phone)}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label htmlFor="wa-message">Mensagem inicial (editável)</Label>
          <Textarea
            id="wa-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={6}
            className="resize-none text-sm"
          />
          <p className="text-[11px] text-muted-foreground">
            A mensagem é enviada apenas depois que você confirma dentro do WhatsApp.
          </p>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            className="gap-2 bg-emerald-600 hover:bg-emerald-700"
            disabled={!link}
            onClick={() => {
              window.open(link, "_blank", "noopener,noreferrer");
              onOpenChange(false);
            }}
          >
            Abrir WhatsApp
            <ExternalLink className="h-4 w-4" />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}