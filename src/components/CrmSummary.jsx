import { useEffect, useState } from "react";
import { AlarmClock, CircleDollarSign, Trophy } from "lucide-react";
import StatCard from "@/components/StatCard";
import { getCrmSummary } from "@/lib/crm.functions";
import { formatMoney } from "@/lib/crm-rules";

export default function CrmSummary() {
  const [data, setData] = useState(null);
  useEffect(() => {
    getCrmSummary().then(setData).catch(() => setData({ open: 0, openCount: 0, won: 0, wonCount: 0, openTasks: 0, overdueTasks: 0 }));
  }, []);
  return (
    <div className="mt-3 grid gap-3 sm:grid-cols-3">
      <StatCard label="Em negociação" value={formatMoney(data?.open)} hint={`${data?.openCount ?? 0} contato(s) em andamento`} icon={CircleDollarSign} tone="amber" loading={!data} />
      <StatCard label="Contratos fechados" value={formatMoney(data?.won)} hint={`${data?.wonCount ?? 0} cliente(s)`} icon={Trophy} tone="emerald" loading={!data} />
      <StatCard label="Tarefas abertas" value={data?.openTasks ?? 0} hint={`${data?.overdueTasks ?? 0} atrasada(s)`} icon={AlarmClock} tone={data?.overdueTasks ? "rose" : "sky"} loading={!data} />
    </div>
  );
}
