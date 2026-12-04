import { createFileRoute } from "@tanstack/react-router";
import PageHeader from "@/components/PageHeader";
import TaskList from "@/components/TaskList";

export const Route = createFileRoute("/_authenticated/tarefas")({
  head: () => ({ meta: [{ title: "Tarefas e lembretes · SM Solution Math Leads" }] }),
  component: () => (
    <div>
      <PageHeader eyebrow="CRM" title="Tarefas e lembretes" subtitle="Seus retornos e pendências. As atrasadas aparecem em vermelho." />
      <div className="surface p-5">
        <TaskList showLead />
      </div>
    </div>
  ),
});
