import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Check, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SEGMENT_OPTIONS, SERVICE_OPTIONS } from "@/lib/constants";
import { saveAgency } from "@/lib/agency";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/onboarding")({
  head: () => ({ meta: [{ title: "Configure sua agência · SM Solution Math Leads" }] }),
  component: OnboardingPage,
});

function Chip({ active, children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1.5 text-sm transition-colors",
        active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary/60"
      )}
    >
      {children}
    </button>
  );
}

function OnboardingPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [about, setAbout] = useState("");
  const [services, setServices] = useState([]);
  const [niches, setNiches] = useState([]);

  const toggle = (list, setList, value) =>
    setList(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

  const steps = [
    {
      title: "Qual é o nome da sua agência?",
      hint: "Só pra personalizar o seu painel.",
      valid: name.trim().length > 1,
      body: <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Agência Alfa Marketing" className="h-11" />,
    },
    {
      title: "O que a sua agência faz?",
      hint: "Conte em uma ou duas frases, do seu jeito.",
      valid: about.trim().length > 4,
      body: <Textarea value={about} onChange={(e) => setAbout(e.target.value)} rows={4} placeholder="Ex.: Fazemos tráfego pago e sites para clínicas e consultórios." />,
    },
    {
      title: "Quais serviços você vende?",
      hint: "Marque quantos quiser.",
      valid: services.length > 0,
      body: (
        <div className="flex flex-wrap gap-2">
          {SERVICE_OPTIONS.map((s) => (
            <Chip key={s} active={services.includes(s)} onClick={() => toggle(services, setServices, s)}>{s}</Chip>
          ))}
        </div>
      ),
    },
    {
      title: "Quais nichos você quer prospectar?",
      hint: "Vamos mostrar primeiro os leads desses nichos.",
      valid: niches.length > 0,
      body: (
        <div className="flex flex-wrap gap-2">
          {SEGMENT_OPTIONS.map((s) => (
            <Chip key={s} active={niches.includes(s)} onClick={() => toggle(niches, setNiches, s)}>{s}</Chip>
          ))}
        </div>
      ),
    },
  ];

  const current = steps[step];
  const isLast = step === steps.length - 1;

  const finish = async () => {
    setSaving(true);
    try {
      await saveAgency({ name: name.trim(), about: about.trim(), services, niches });
      await queryClient.invalidateQueries();
      toast.success("Perfil criado! Já separamos leads para você.");
      navigate({ to: "/leads" });
    } catch {
      toast.error("Não foi possível salvar. Tente novamente.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl py-6">
      <div className="mb-6 flex items-center gap-2 text-primary">
        <Sparkles className="h-5 w-5" />
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em]">Passo {step + 1} de {steps.length}</p>
      </div>
      <div className="surface p-6 sm:p-8">
        <h1 className="font-heading text-2xl font-extrabold leading-tight">{current.title}</h1>
        <p className="mb-5 mt-1.5 text-sm text-muted-foreground">{current.hint}</p>
        {current.body}
        <div className="mt-8 flex items-center justify-between">
          <Button variant="ghost" onClick={() => setStep(step - 1)} disabled={step === 0 || saving} className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Voltar
          </Button>
          {isLast ? (
            <Button onClick={finish} disabled={!current.valid || saving} className="gap-2">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Ver meus leads
            </Button>
          ) : (
            <Button onClick={() => setStep(step + 1)} disabled={!current.valid} className="gap-2">
              Continuar <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
