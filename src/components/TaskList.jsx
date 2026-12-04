import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { AlarmClock, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { createTask, deleteTask, listTasks, setTaskDone } from "@/lib/crm.functions";
import { isOverdue } from "@/lib/crm-rules";
import { formatDateTime } from "@/lib/constants";
import { cn } from "@/lib/utils";

/** Tasks and reminders; scoped to one lead when `leadId` is given. */
export default function TaskList({ leadId, canEdit = true, showLead = false }) {
  const [tasks, setTasks] = useState(null);
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    listTasks({ data: leadId ? { leadId } : {} }).then(setTasks).catch(() => setTasks([]));
  }, [leadId]);
  useEffect(load, [load]);

  async function add(e) {
    e.preventDefault();
    setSaving(true);
    const payload = { title };
    if (due) payload.due_at = due;
    if (leadId) payload.leadId = leadId;
    const result = await createTask({ data: payload }).catch(() => ({ ok: false }));
    setSaving(false);
    if (!result.ok) return toast.error(result.message || "Não foi possível criar a tarefa.");
    setTitle("");
    setDue("");
    load();
  }

  async function toggle(task) {
    setTasks((list) => list.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t)));
    await setTaskDone({ data: { taskId: task.id, done: !task.done } }).catch(() => load());
  }

  async function remove(task) {
    await deleteTask({ data: { taskId: task.id } }).catch(() => {});
    load();
  }

  const sorted = (tasks || []).slice().sort((a, b) => Number(a.done) - Number(b.done));

  return (
    <div>
      {canEdit && (
        <form onSubmit={add} className="mb-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_200px_auto]">
          <Input aria-label="Nova tarefa" placeholder="Ex.: Ligar para enviar proposta" value={title} onChange={(e) => setTitle(e.target.value)} required minLength={2} />
          <Input aria-label="Data do lembrete" type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} />
          <Button type="submit" disabled={saving} className="gap-1.5">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Adicionar
          </Button>
        </form>
      )}
      {!tasks ? (
        <p className="text-sm text-muted-foreground">Carregando tarefas...</p>
      ) : sorted.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhuma tarefa por aqui.</p>
      ) : (
        <ul className="divide-y divide-border">
          {sorted.map((task) => {
            const late = isOverdue(task);
            return (
              <li key={task.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-2.5">
                <Checkbox checked={task.done} onCheckedChange={() => toggle(task)} aria-label={`Concluir ${task.title}`} />
                <div className="min-w-0">
                  <p className={cn("truncate text-sm font-medium", task.done && "text-muted-foreground line-through")}>{task.title}</p>
                  <p className="flex flex-wrap items-center gap-x-2 text-[11px] text-muted-foreground">
                    {task.due_at && (
                      <span className={cn("inline-flex items-center gap-1", late && "font-semibold text-destructive")}>
                        <AlarmClock className="h-3 w-3" /> {formatDateTime(task.due_at)}
                        {late && " · atrasada"}
                      </span>
                    )}
                    {showLead && task.lead_id && (
                      <Link to="/lead/$leadId" params={{ leadId: task.lead_id }} className="text-primary hover:underline">
                        {task.lead_company}
                      </Link>
                    )}
                  </p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => remove(task)} aria-label={`Excluir ${task.title}`} className="text-muted-foreground hover:text-destructive">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
