import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Activity, Loader2 } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { listActivities } from "@/lib/admin.functions";
import { useAuth } from "@/lib/AuthContext";
import { formatDateTime } from "@/lib/constants";

export const Route = createFileRoute("/_authenticated/atividades")({
  head: () => ({ meta: [{ title: "Atividades · SM Solution Math Leads" }] }),
  component: ActivitiesPage,
});

function ActivitiesPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    listActivities()
      .then((rows) => setActivities(rows || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="surface flex flex-col items-center justify-center px-6 py-16 text-center">
        <p className="font-heading text-base font-bold">Área restrita</p>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          O histórico de atividades é visível apenas para administradores.
        </p>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Auditoria"
        title="Histórico de atividades"
        subtitle="Ações da equipe, alterações de permissão e execuções do agente de captação."
      />

      {loading ? (
        <div className="surface flex h-64 items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : activities.length === 0 ? (
        <div className="surface flex flex-col items-center justify-center px-6 py-16 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Activity className="h-6 w-6" />
          </span>
          <p className="mt-4 font-heading text-base font-bold">Nenhuma atividade registrada</p>
          <p className="mt-1 text-sm text-muted-foreground">As ações da equipe aparecerão aqui.</p>
        </div>
      ) : (
        <div className="surface divide-y divide-border">
          {activities.map((activity) => (
            <div key={activity.id} className="flex flex-wrap items-start justify-between gap-2 px-5 py-3.5">
              <div className="min-w-0">
                <p className="text-sm font-semibold">{activity.action}</p>
                <p className="text-xs text-muted-foreground">{activity.details}</p>
              </div>
              <div className="text-right">
                <p className="text-[11px] font-medium">{activity.actor_name || "Sistema"}</p>
                <p className="text-[11px] text-muted-foreground">{formatDateTime(activity.created_date)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}