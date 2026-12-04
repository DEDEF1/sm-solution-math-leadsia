import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { DragDropContext, Draggable, Droppable } from "@hello-pangea/dnd";
import { Loader2, MapPin } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/PageHeader";
import { LEAD_STATUS } from "@/components/StatusBadge";
import { getPipeline, moveLeadStage } from "@/lib/crm.functions";
import { PIPELINE_STATUSES, formatMoney } from "@/lib/crm-rules";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/funil")({
  head: () => ({ meta: [{ title: "Funil de vendas · SM Solution Math Leads" }] }),
  component: PipelinePage,
});

function PipelinePage() {
  const [leads, setLeads] = useState(null);

  useEffect(() => {
    getPipeline()
      .then(setLeads)
      .catch(() => {
        setLeads([]);
        toast.error("Não foi possível carregar o funil.");
      });
  }, []);

  async function onDragEnd({ draggableId, destination, source }) {
    if (!destination || destination.droppableId === source.droppableId) return;
    const status = destination.droppableId;
    const previous = leads;
    setLeads((list) => list.map((l) => (l.id === draggableId ? { ...l, status } : l)));
    try {
      const result = await moveLeadStage({ data: { leadId: draggableId, status } });
      if (!result.ok) throw new Error(result.message);
      toast.success(`Movido para "${LEAD_STATUS[status].label}".`);
    } catch (err) {
      setLeads(previous);
      toast.error(err.message || "Não foi possível mover o contato.");
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="CRM"
        title="Funil de vendas"
        subtitle="Arraste cada contato para a etapa em que ele está. O histórico do lead registra cada mudança."
      />
      {!leads ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Carregando funil...
        </div>
      ) : (
        <DragDropContext onDragEnd={onDragEnd}>
          <div className="flex gap-3 overflow-x-auto pb-4">
            {PIPELINE_STATUSES.map((status) => {
              const items = leads.filter((l) => l.status === status);
              const total = items.reduce((sum, l) => sum + l.deal_value, 0);
              return (
                <Droppable droppableId={status} key={status}>
                  {(provided, snapshot) => (
                    <section
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      aria-label={LEAD_STATUS[status].label}
                      className={cn(
                        "flex w-[260px] shrink-0 flex-col rounded-xl border border-border bg-secondary/50 p-2.5 transition-colors",
                        snapshot.isDraggingOver && "bg-accent"
                      )}
                    >
                      <header className="mb-2 px-1">
                        <div className="flex items-center justify-between gap-2">
                          <h2 className="text-sm font-bold">{LEAD_STATUS[status].label}</h2>
                          <span className="rounded-full bg-card px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                            {items.length}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground">{formatMoney(total)}</p>
                      </header>
                      <div className="flex min-h-[120px] flex-1 flex-col gap-2">
                        {items.map((lead, index) => (
                          <Draggable draggableId={lead.id} index={index} key={lead.id}>
                            {(drag, dragSnap) => (
                              <article
                                ref={drag.innerRef}
                                {...drag.draggableProps}
                                {...drag.dragHandleProps}
                                className={cn("surface p-3 text-sm", dragSnap.isDragging && "ring-2 ring-primary")}
                              >
                                <Link
                                  to="/lead/$leadId"
                                  params={{ leadId: lead.id }}
                                  className="block truncate font-semibold hover:text-primary"
                                >
                                  {lead.company_name}
                                </Link>
                                {lead.city && (
                                  <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                                    <MapPin className="h-3 w-3" /> {lead.city}
                                  </p>
                                )}
                                <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                                  <span className="font-semibold text-foreground">{formatMoney(lead.deal_value)}</span>
                                  <span className="truncate text-muted-foreground">{lead.assigned_to_name}</span>
                                </div>
                              </article>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}
                      </div>
                    </section>
                  )}
                </Droppable>
              );
            })}
          </div>
        </DragDropContext>
      )}
      {leads && leads.length === 0 && (
        <p className="mt-2 text-sm text-muted-foreground">
          Nenhum contato no funil ainda. Assuma um lead em{" "}
          <Link to="/leads" className="font-medium text-primary hover:underline">Leads Disponíveis</Link>.
        </p>
      )}
    </div>
  );
}
