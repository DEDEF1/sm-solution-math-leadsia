import { Lock, Mail, User, UserPlus } from "lucide-react";
import { useState } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthError, AuthLink, GoogleButton, OrDivider, SubmitButton } from "@/components/auth/parts";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { safeReturnTo } from "@/lib/authReturnTo";

function Field({ id, label, icon: Icon, ...props }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Icon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input id={id} className="h-12 pl-10" required {...props} />
      </div>
    </div>
  );
}

export function RegisterPage() {
  const returnTo = safeReturnTo();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function register(e) {
    e.preventDefault();
    setError("");
    if (password !== confirm) return setError("As senhas não coincidem.");
    setBusy(true);
    const { error: err } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: window.location.origin + "/login", data: { full_name: name } },
    });
    setBusy(false);
    if (err) return setError(err.message || "Não foi possível criar a conta.");
    setSent(true);
  }

  if (sent) {
    return (
      <AuthLayout icon={Mail} title="Confirme seu e-mail" subtitle={`Enviamos um link de confirmação para ${email}.`}>
        <p className="mb-4 text-center text-sm text-muted-foreground">Clique no link do e-mail e depois entre na plataforma.</p>
        <AuthLink to="/login" returnTo={returnTo} className="block text-center text-sm font-medium text-primary hover:underline">
          Voltar para o login
        </AuthLink>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout icon={UserPlus} title="Solicitar acesso" subtitle="Crie sua conta para acessar a plataforma">
      <GoogleButton returnTo={returnTo} onError={setError} />
      <OrDivider />
      <AuthError>{error}</AuthError>
      <form onSubmit={register} className="space-y-4">
        <Field id="register-name" label="Nome completo" icon={User} autoComplete="name" placeholder="Seu nome" value={name} onChange={(e) => setName(e.target.value)} disabled={busy} />
        <Field id="register-email" label="E-mail" icon={Mail} type="email" autoComplete="email" placeholder="nome@empresa.com.br" value={email} onChange={(e) => setEmail(e.target.value)} disabled={busy} />
        <Field id="register-password" label="Senha" icon={Lock} type="password" autoComplete="new-password" minLength={6} placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} disabled={busy} />
        <Field id="register-confirm" label="Confirmar senha" icon={Lock} type="password" autoComplete="new-password" placeholder="••••••••" value={confirm} onChange={(e) => setConfirm(e.target.value)} disabled={busy} />
        <SubmitButton busy={busy} busyLabel="Criando conta...">Criar conta</SubmitButton>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Já tem uma conta?{" "}
        <AuthLink to="/login" returnTo={returnTo}>Entrar</AuthLink>
      </p>
    </AuthLayout>
  );
}
