import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Menu, LogOut, ShieldCheck, Bell } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/AuthContext";
import { getAvailableCount } from "@/lib/leads.functions";
import { agentTick } from "@/lib/agent.functions";
import Sidebar from "@/components/Sidebar";
import logo from "@/assets/sm-logo.png";

function initials(name) {
  if (!name) return "SM";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [available, setAvailable] = useState(0);
  const isAdmin = user?.role === "admin";

  useEffect(() => {
    let alive = true;
    const refresh = () => {
      getAvailableCount()
        .then((result) => {
          if (alive) setAvailable(result.available || 0);
        })
        .catch(() => {});
    };
    refresh();
    const timer = setInterval(refresh, 60000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    const timer = setTimeout(() => {
      agentTick().catch(() => {});
    }, 4000);
    return () => clearTimeout(timer);
  }, [isAdmin]);

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] lg:block">
        <Sidebar user={user} />
      </aside>

      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-xl">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2 lg:hidden">
              <Sheet open={open} onOpenChange={setOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" className="text-foreground">
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-[280px] border-0 p-0">
                  <Sidebar user={user} onNavigate={() => setOpen(false)} />
                </SheetContent>
              </Sheet>
              <Link to="/dashboard" className="flex items-center gap-2">
                <img src={logo} alt="SM Solution Math" className="h-8 w-8 rounded-full" />
                <span className="font-heading text-sm font-bold">SM Solution Math Leads</span>
              </Link>
            </div>

            <div className="hidden items-center gap-2 text-xs font-medium text-muted-foreground lg:flex">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Sistema operacional
              </span>
              <span className="text-border">/</span>
              <span>SM Solution Math Leads · Prospecção comercial</span>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                to="/leads"
                className="relative flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:text-foreground"
                title={`${available} lead(s) disponível(is)`}
              >
                <Bell className="h-[18px] w-[18px]" />
                {available > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">
                    {available > 99 ? "99+" : available}
                  </span>
                )}
              </Link>
              <div className="hidden text-right sm:block">
                <p className="max-w-[180px] truncate text-sm font-semibold leading-tight">
                  {user?.full_name || user?.email || "Carregando"}
                </p>
                <p className="flex items-center justify-end gap-1 text-[11px] text-muted-foreground">
                  {isAdmin && <ShieldCheck className="h-3 w-3 text-primary" />}
                  {isAdmin ? "Administrador" : "Funcionário"}
                </p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-navy font-heading text-xs font-bold text-white">
                {initials(user?.full_name || user?.email)}
              </div>
              <Button
                variant="ghost"
                size="icon"
                title="Sair"
                onClick={() => logout()}
                className="text-muted-foreground hover:text-destructive"
              >
                <LogOut className="h-[18px] w-[18px]" />
              </Button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>

        <footer className="mx-auto w-full max-w-[1400px] px-4 pb-6 text-[11px] text-muted-foreground sm:px-6 lg:px-8">
          Dados da empresa:{" "}
          <a href="mailto:soluctionmath@gmail.com" className="underline transition-colors hover:text-foreground">soluctionmath@gmail.com</a>
          {" · Mapas "}
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noreferrer"
            className="underline transition-colors hover:text-foreground"
          >
            © OpenStreetMap
          </a>
        </footer>
      </div>
    </div>
  );
}