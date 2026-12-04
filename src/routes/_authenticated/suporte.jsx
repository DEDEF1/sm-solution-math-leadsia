import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Bot, Loader2, MessageSquarePlus, Send, Sparkles, Trash2, User } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  askSupport,
  createSupportConversation,
  deleteSupportConversation,
  getSupportMessages,
  listSupportConversations,
} from "@/lib/support.functions";
import { formatDateTime } from "@/lib/constants";

export const Route = createFileRoute("/_authenticated/suporte")({
  head: () => ({ meta: [{ title: "Suporte IA · SM Solution Math Leads" }] }),
  component: SupportPage,
});

const SUGGESTIONS = [
  "Como assumir um lead?",
  "Como abrir o WhatsApp?",
  "Como atualizar o status de um contato?",
  "Como funciona o agente de captação?",
];

function SupportPage() {
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef(null);
  const skipReload = useRef(false);

  const loadConversations = useCallback(async () => {
    const rows = await listSupportConversations();
    setConversations(rows || []);
    return rows || [];
  }, []);

  useEffect(() => {
    loadConversations()
      .then((rows) => {
        if (rows[0]) setActiveId(rows[0].id);
      })
      .finally(() => setLoading(false));
  }, [loadConversations]);

  useEffect(() => {
    if (!activeId) {
      setMessages([]);
      return;
    }
    if (skipReload.current) {
      skipReload.current = false;
      return;
    }
    getSupportMessages({ data: { conversationId: activeId } })
      .then((rows) => setMessages(rows || []))
      .catch(() => setMessages([]));
  }, [activeId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending]);

  const startConversation = async () => {
    const conversation = await createSupportConversation();
    await loadConversations();
    setActiveId(conversation.id);
    setMessages([]);
  };

  const send = async (text) => {
    const content = (text ?? input).trim();
    if (!content || sending) return;

    let conversationId = activeId;
    if (!conversationId) {
      const conversation = await createSupportConversation();
      conversationId = conversation.id;
      skipReload.current = true;
      setActiveId(conversationId);
    }

    setInput("");
    setSending(true);
    setMessages((prev) => [
      ...prev,
      { id: `temp-${Date.now()}`, role: "user", content, created_date: new Date().toISOString() },
    ]);

    try {
      const result = await askSupport({ data: { conversationId, message: content } });
      if (result.ok) {
        setMessages((prev) => [
          ...prev,
          { id: `reply-${Date.now()}`, role: "assistant", content: result.reply, created_date: new Date().toISOString() },
        ]);
      } else {
        toast.error(result.message || "Não foi possível responder agora.");
      }
      await loadConversations();
    } catch {
      toast.error("O assistente não respondeu. Tente novamente.");
    } finally {
      setSending(false);
    }
  };

  const removeConversation = async (id) => {
    const result = await deleteSupportConversation({ data: { conversationId: id } });
    if (result.ok) {
      toast.success(result.message);
      const rows = await loadConversations();
      setActiveId(rows[0]?.id || null);
    } else {
      toast.error(result.message);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Assistente interno"
        title="Suporte IA"
        subtitle="Tire dúvidas sobre o sistema, os processos e o uso da plataforma."
        actions={
          <Button size="sm" onClick={startConversation} className="gap-2">
            <MessageSquarePlus className="h-4 w-4" />
            Nova conversa
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <div className="surface overflow-hidden">
          <div className="border-b border-border px-4 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Conversas</p>
          </div>
          {loading ? (
            <div className="space-y-2 p-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-10 animate-pulse rounded-lg bg-muted" />
              ))}
            </div>
          ) : conversations.length === 0 ? (
            <p className="px-4 py-6 text-xs text-muted-foreground">Nenhuma conversa ainda.</p>
          ) : (
            <div className="max-h-[420px] divide-y divide-border overflow-y-auto">
              {conversations.map((conversation) => (
                <div
                  key={conversation.id}
                  className={cn(
                    "group flex items-center gap-2 px-4 py-2.5 transition-colors",
                    activeId === conversation.id ? "bg-primary/[0.06]" : "hover:bg-secondary/60"
                  )}
                >
                  <button onClick={() => setActiveId(conversation.id)} className="min-w-0 flex-1 text-left">
                    <p className="truncate text-xs font-semibold">{conversation.title}</p>
                    <p className="text-[10px] text-muted-foreground">{formatDateTime(conversation.last_message_at)}</p>
                  </button>
                  <button
                    onClick={() => removeConversation(conversation.id)}
                    className="text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
                    title="Excluir conversa"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="surface flex h-[600px] flex-col overflow-hidden">
          <div className="flex items-center gap-2 border-b border-border px-5 py-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Bot className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-semibold">Assistente SM Solution Math Leads</p>
              <p className="text-[11px] text-muted-foreground">Responde com base no manual interno</p>
            </div>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
            {messages.length === 0 && (
              <div className="mx-auto max-w-md pt-6 text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Sparkles className="h-6 w-6" />
                </span>
                <p className="mt-3 font-heading text-base font-bold">Como posso ajudar?</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Pergunte sobre qualquer funcionalidade do SM Solution Math Leads.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => send(s)}
                      className="rounded-full border border-border bg-card px-3 py-1.5 text-[12px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((message) => (
              <div
                key={message.id}
                className={cn("flex gap-2.5", message.role === "user" ? "justify-end" : "justify-start")}
              >
                {message.role === "assistant" && (
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-navy text-white">
                    <Bot className="h-3.5 w-3.5" />
                  </span>
                )}
                <div
                  className={cn(
                    "max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
                    message.role === "user"
                      ? "rounded-br-md bg-primary text-white"
                      : "rounded-bl-md bg-secondary text-foreground"
                  )}
                >
                  {message.content}
                </div>
                {message.role === "user" && (
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
                    <User className="h-3.5 w-3.5" />
                  </span>
                )}
              </div>
            ))}

            {sending && (
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-navy text-white">
                  <Bot className="h-3.5 w-3.5" />
                </span>
                <div className="flex items-center gap-1 rounded-2xl rounded-bl-md bg-secondary px-3.5 py-3">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.2s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.1s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground" />
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="border-t border-border p-3 sm:p-4">
            <div className="flex items-end gap-2">
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                rows={2}
                placeholder="Escreva sua dúvida sobre o sistema..."
                className="resize-none text-sm"
              />
              <Button onClick={() => send()} disabled={sending || !input.trim()} size="icon" className="h-10 w-10 shrink-0">
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </Button>
            </div>
            <p className="mt-2 text-[10px] text-muted-foreground">
              O assistente responde apenas com informações do manual interno. Em caso de dúvida não encontrada, fale
              com um administrador.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}