import { cn } from "@/lib/utils";

const TONES = {
  primary: "bg-primary/10 text-primary ring-primary/20",
  navy: "bg-navy/[0.07] text-navy ring-navy/15",
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  amber: "bg-amber-50 text-amber-700 ring-amber-200",
  rose: "bg-rose-50 text-rose-700 ring-rose-200",
  sky: "bg-sky-50 text-sky-700 ring-sky-200",
  violet: "bg-violet-50 text-violet-700 ring-violet-200",
};

export default function StatCard({ label, value, hint, icon: Icon, tone = "primary", loading }) {
  return (
    <div className="surface fade-up group p-4 transition-shadow hover:shadow-[0_1px_2px_rgba(15,23,42,0.05),0_16px_40px_-24px_rgba(15,23,42,0.45)]">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[12px] font-medium leading-tight text-muted-foreground">{label}</p>
        {Icon && (
          <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ring-1", TONES[tone])}>
            <Icon className="h-4 w-4" strokeWidth={2} />
          </span>
        )}
      </div>
      <p className="mt-2.5 font-heading text-[26px] font-extrabold leading-none tracking-tight">
        {loading ? <span className="inline-block h-7 w-12 animate-pulse rounded bg-muted" /> : value}
      </p>
      {hint && <p className="mt-2 text-[11px] leading-snug text-muted-foreground">{hint}</p>}
    </div>
  );
}