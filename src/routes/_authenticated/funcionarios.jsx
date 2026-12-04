import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2, MailPlus, ShieldCheck, UserPlus } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { inviteEmployee, listEmployees, updateEmployeeRole } from "@/lib/admin.functions";
import { useAuth } from "@/lib/AuthContext";
import { formatDateTime } from "@/lib/constants";

export const Route = createFileRoute("/_authenticated/funcionarios")({
  head: () => ({ meta: [{ title: "Funcionários · SM Solution Math Leads" }] }),
  component: EmployeesPage,
});

function EmployeesPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("user");
  const [inviting, setInviting] = useState(false);

  const load = useCallback(async () => {
    const rows = await listEmployees();
    setEmployees(rows || []);
  }, []);

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    load()
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isAdmin, load]);

  const handleInvite = async () => {
    if (!email.trim()) return;
    setInviting(true);
    try {
      const result = await inviteEmployee({ data: { email: email.trim(), role } });
      toast.success(result.message);
      setOpen(false);
      setEmail("");
      setRole("user");
      await load();
    } catch {
      toast.error("Não foi possível enviar o convite. Verifique o e-mail informado.");
    } finally {
      setInviting(false);
    }
  };

  const changeRole = async (employee, nextRole) => {
    const result = await updateEmployeeRole({ data: { userId: employee.id, role: nextRole } });
    if (result.ok) {
      toast.success(result.message);
      await load();
    } else {
      toast.error(result.message);
    }
  };

  if (!isAdmin) {
    return (
      <div className="surface flex flex-col items-center justify-center px-6 py-16 text-center">
        <p className="font-heading text-base font-bold">Área restrita</p>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          O gerenciamento de funcionários é exclusivo do administrador.
        </p>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Equipe"
        title="Funcionários"
        subtitle="Convide pessoas para a operação e defina quem tem acesso administrativo."
        actions={
          <Button size="sm" onClick={() => setOpen(true)} className="gap-2">
            <UserPlus className="h-4 w-4" />
            Convidar funcionário
          </Button>
        }
      />

      {loading ? (
        <div className="surface space-y-3 p-5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-12 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      ) : (
        <div className="surface overflow-hidden">
          <div className="hidden grid-cols-12 gap-3 border-b border-border bg-secondary/50 px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground sm:grid">
            <div className="col-span-5">Funcionário</div>
            <div className="col-span-3">Entrada</div>
            <div className="col-span-4 text-right">Permissão</div>
          </div>
          <div className="divide-y divide-border">
            {employees.map((employee) => (
              <div key={employee.id} className="grid grid-cols-1 gap-2 px-4 py-3.5 sm:grid-cols-12 sm:items-center sm:px-5">
                <div className="sm:col-span-5">
                  <p className="flex items-center gap-1.5 text-sm font-semibold">
                    {employee.full_name || "Sem nome"}
                    {employee.role === "admin" && <ShieldCheck className="h-3.5 w-3.5 text-primary" />}
                    {employee.id === user?.id && (
                      <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                        você
                      </span>
                    )}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">{employee.email}</p>
                </div>
                <div className="text-[11px] text-muted-foreground sm:col-span-3">
                  {formatDateTime(employee.created_date)}
                </div>
                <div className="sm:col-span-4 sm:flex sm:justify-end">
                  <Select
                    value={employee.role}
                    disabled={employee.id === user?.id}
                    onValueChange={(value) => changeRole(employee, value)}
                  >
                    <SelectTrigger className="h-8 w-full sm:w-[160px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="user">Funcionário</SelectItem>
                      <SelectItem value="admin">Administrador</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-4 rounded-xl border border-dashed border-border p-4 text-xs leading-relaxed text-muted-foreground">
        <p className="flex items-center gap-2 font-semibold text-foreground">
          <MailPlus className="h-4 w-4 text-primary" />
          Como funciona o convite
        </p>
        <p className="mt-1">
          O convidado recebe um e-mail com o link de acesso e cria a própria senha. Administradores veem todos os
          leads, relatórios e configurações; funcionários acessam a fila de leads, a própria carteira e o Suporte IA.
        </p>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading">Convidar funcionário</DialogTitle>
            <DialogDescription>
              O convite é enviado por e-mail. A pessoa define a senha no primeiro acesso.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-xs">E-mail corporativo</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nome@empresa.com.br"
                className="mt-1 h-9"
              />
            </div>
            <div>
              <Label className="text-xs">Permissão</Label>
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger className="mt-1 h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">Funcionário</SelectItem>
                  <SelectItem value="admin">Administrador</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleInvite} disabled={inviting || !email.trim()} className="gap-2">
              {inviting && <Loader2 className="h-4 w-4 animate-spin" />}
              Enviar convite
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}