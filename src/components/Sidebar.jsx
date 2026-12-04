import { Link } from "@tanstack/react-router";
import { LayoutDashboard, Inbox, Briefcase, Bot, BarChart3, MessageSquare, Settings, Users, Activity, Sparkles, Layers, KanbanSquare, Handshake, ListChecks } from "lucide-react";
import { cn } from "@/lib/utils";
import logo from "@/assets/sm-logo.png";

const MAIN_NAV = [
  { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard, exact: true },
  { label: "Funil (CRM)", to: "/funil", icon: KanbanSquare },
  { label: "Clientes", to: "/clientes", icon: Handshake },
  { label: "Tarefas", to: "/tarefas", icon: ListChecks },
  { label: "Leads Disponíveis", to: "/leads", icon: Inbox },
  { label: "Meus Leads", to: "/meus-leads", icon: Briefcase },
  { label: "Agente de IA", to: "/agente", icon: Bot, admin: true },
  { label: "Relatórios", to: "/relatorios", icon: BarChart3, admin: true },
  { label: "Suporte IA", to: "/suporte", icon: MessageSquare },
  { label: "Configurações", to: "/configuracoes", icon: Settings },
];

const ADMIN_NAV = [
  { label: "Todos os Leads", to: "/leads-admin", icon: Layers },
  { label: "Funcionários", to: "/funcionarios", icon: Users },
  { label: "Atividades", to: "/atividades", icon: Activity },
];

function NavItem({ item, isAdmin, onNavigate }) {
  const Icon = item.icon;
  if (item.admin && !isAdmin) return null;
  return (
    <Link
      to={item.to}
      activeOptions={{ exact: !!item.exact }}
      onClick={onNavigate}
      className="group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-white/70 transition-all hover:bg-white/10 hover:text-white"
      activeProps={{ className: "bg-white/12 text-white" }}
    >
      <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-primary opacity-0 transition-opacity group-[.active]:opacity-100" />
      <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.8} />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

export default function Sidebar({ user, onNavigate }) {
  const isAdmin = user?.role === "admin";
  return (
    <div className="flex h-full flex-col bg-navy text-white">
      <div className="flex items-center gap-3 px-5 py-6">
        <img src={logo} alt="SM Solution Math" className="h-10 w-10 shrink-0 rounded-full bg-white" />
        <div className="min-w-0">
          <p className="truncate font-heading text-[15px] font-extrabold leading-tight tracking-tight">SM Solution Math Leads</p>
          <p className="truncate text-[11px] font-medium uppercase tracking-[0.14em] text-white/50">Prospecção e CRM</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
        <p className="px-3 pb-2 pt-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/35">Operação</p>
        {MAIN_NAV.map((item) => (
          <NavItem key={item.to} item={item} isAdmin={isAdmin} onNavigate={onNavigate} />
        ))}

        {isAdmin && (
          <>
            <p className="px-3 pb-2 pt-5 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/35">Administração</p>
            {ADMIN_NAV.map((item) => (
              <NavItem key={item.to} item={item} isAdmin={isAdmin} onNavigate={onNavigate} />
            ))}
          </>
        )}
      </nav>

      <div className="mx-3 mb-3 rounded-xl border border-white/10 bg-white/[0.06] p-3">
        <div className="flex items-center gap-2 text-[11px] font-medium text-white/60">
          <Sparkles className="h-3.5 w-3.5 text-sky-300" />
          <span>Prospecção inteligente</span>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-white/40">
          Leads captados por IA, prontos para contato.
        </p>
      </div>
    </div>
  );
}