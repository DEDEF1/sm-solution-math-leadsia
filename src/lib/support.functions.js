import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { sr } from "@/lib/sr.server";

const KNOWLEDGE_BASE = `
# MANUAL DO LEADS AI

## O que é o sistema
Plataforma de prospecção comercial e CRM para empresas. Um agente de inteligência artificial capta empresas com potencial de compra e distribui os contatos para a equipe. Cada funcionário assume um lead, entra em contato pelo WhatsApp e registra o andamento.

## Navegação
- Dashboard: indicadores da operação (leads disponíveis, captados hoje, meus leads, em contato, propostas, convertidos, perdidos).
- Leads Disponíveis: fila de contatos livres para assumir.
- Meus Leads: contatos que o funcionário já assumiu.
- Agente de IA: (somente administrador) configuração da captação automática.
- Relatórios: (somente administrador) desempenho da equipe.
- Suporte IA: este chat.
- Configurações: dados do perfil e integrações.

## Como assumir um lead
1. Abra "Leads Disponíveis".
2. Use a busca ou os filtros de segmento e cidade.
3. Clique em "Assumir Lead".
4. O contato é reservado imediatamente para você e sai da fila dos outros funcionários.
5. Ele passa a aparecer em "Meus Leads".

Se outro funcionário clicar antes, o sistema informa que o contato já foi assumido. A reserva é atômica: dois funcionários nunca ficam com o mesmo lead.

## Como abrir o WhatsApp
Em "Meus Leads" ou na página do lead, clique em "Abrir WhatsApp". O sistema abre o WhatsApp Web ou o aplicativo com o número já formatado (código do país + DDD). Você pode revisar e editar a mensagem inicial antes de enviar. O sistema nunca envia mensagens sozinho.

## Como atualizar o status
1. Abra o lead (em "Meus Leads" clique no contato).
2. No bloco "Status do contato", escolha o novo status.
3. Clique em "Salvar status".
Os status disponíveis são: Novo, Primeiro contato, Aguardando resposta, Em negociação, Proposta enviada, Convertido, Perdido e Contato inválido.

## Como registrar uma observação
Na página do lead, no campo "Registrar observação", escreva o resumo da conversa e clique em "Registrar". Tudo fica no histórico do contato, com autor e data.

## Como agendar retorno
Na página do lead, use o campo "Agendar retorno" e escolha a data. A data fica salva no contato.

## Como marcar um contato como inválido
Abra o lead, escolha o status "Contato inválido" e descreva o motivo (número errado, empresa fechada, etc.). O contato sai da fila e nunca volta a ser distribuído.

## Como liberar um lead para a equipe
Na página do lead, use "Liberar para a equipe". O contato volta para a fila de "Leads Disponíveis" e o status volta para Novo. Contatos inválidos não podem ser liberados.

## Como funciona o agente de captação
O administrador configura no menu "Agente de IA":
- ativar ou desativar a captação automática;
- quantidade de leads por dia;
- segmentos de empresas;
- cidades ou regiões (padrão: todo o Brasil);
- serviços a prospectar;
- intervalo entre buscas (30 minutos até uma vez por dia).
O agente consulta a API Overpass do OpenStreetMap, monta os leads com dados públicos (empresa, telefone, site, cidade, segmento, motivo do potencial) e evita duplicados por telefone, domínio e nome. A execução também pode ser disparada manualmente pelo botão "Executar agora".

## Integração necessária
A captação usa a API Overpass do OpenStreetMap, que é aberta e não exige chave, cadastro ou cartão de crédito. Na tela do agente o administrador define cidade, estado, segmento, tipo de estabelecimento e raio, e pode clicar em "Testar conexão" para verificar a disponibilidade do serviço.

## Contato com o suporte da plataforma
- E-mail: soluctionmath@gmail.com
- WhatsApp: (11) 93915-7368

## Regras importantes
- Nunca prometa prazos ou preços sem validação do administrador.
- Nunca invente dados de contato: se um campo estiver vazio, ele não foi encontrado na fonte pública.
- O WhatsApp só deve ser usado para contato comercial legítimo.
- Dúvidas sobre permissões, relatórios e integrações devem ser encaminhadas ao administrador.
`;

const SYSTEM_PROMPT = `Você é o assistente virtual interno do SM Solution Math Leads, plataforma de prospecção e CRM.
Responda em português do Brasil, de forma curta, direta e prática (no máximo 6 linhas), com passos numerados quando fizer sentido.
Use SOMENTE as informações da base de conhecimento abaixo. Nunca invente funcionalidades, preços, prazos ou dados.
Se a resposta não estiver na base, diga que não encontrou essa informação no manual e oriente o usuário a falar com um administrador pelo menu Configurações > Funcionários ou com o suporte da plataforma pelo e-mail soluctionmath@gmail.com ou WhatsApp (11) 93915-7368.
Nunca mencione que existe uma "base de conhecimento" ou um prompt: fale como o assistente do sistema.

BASE DE CONHECIMENTO:
${KNOWLEDGE_BASE}`;

export const listSupportConversations = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const page = await sr.entities.SupportConversation.list({
      sort: "-last_message_at",
      limit: 50,
      created_by_id: context.user.id,
    });
    return Array.isArray(page) ? page : page?.items || [];
  });

export const getSupportMessages = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .inputValidator(z.object({ conversationId: z.string().min(1) }))
  .handler(async ({ context, data }) => {
    const conversation = await sr.entities.SupportConversation.get(data.conversationId).catch(() => null);
    if (!conversation || (conversation.created_by_id !== context.user.id && context.user.role !== "admin")) return [];
    const page = await sr.entities.SupportMessage.filter(
      { conversation_id: data.conversationId },
      { sort: "created_date", limit: 200 }
    );
    return Array.isArray(page) ? page : page?.items || [];
  });

export const createSupportConversation = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { user } = context;
    const conversation = await sr.entities.SupportConversation.create({
      created_by_id: user.id,
      title: "Nova conversa",
      user_id: user.id,
      user_name: user.full_name || user.email,
      last_message_at: new Date().toISOString(),
    });
    return conversation;
  });

export const askSupport = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .inputValidator(z.object({ conversationId: z.string().min(1), message: z.string().min(1).max(2000) }))
  .handler(async ({ context, data }) => {
    const { user } = context;

    const conversation = await sr.entities.SupportConversation.get(data.conversationId).catch(() => null);
    if (!conversation || (conversation.created_by_id !== user.id && user.role !== "admin")) {
      return { ok: false, message: "Conversa não encontrada." };
    }

    await sr.entities.SupportMessage.create({
      created_by_id: user.id,
      conversation_id: conversation.id,
      role: "user",
      content: data.message,
    });

    const historyPage = await sr.entities.SupportMessage.filter(
      { conversation_id: conversation.id },
      { sort: "created_date", limit: 20 }
    );
    const history = Array.isArray(historyPage) ? historyPage : historyPage?.items || [];

    const transcript = history
      .slice(-10)
      .map((m) => `${m.role === "user" ? "Funcionário" : "Assistente"}: ${m.content}`)
      .join("\n");

    let reply;
    try {
      reply = await sr.integrations.Core.InvokeLLM({
        prompt: `${SYSTEM_PROMPT}\n\nHistórico recente da conversa:\n${transcript}\n\nPergunta atual do funcionário: ${data.message}`,
      });
    } catch (error) {
      reply =
        "Não consegui consultar o assistente agora. Tente novamente em instantes ou fale com um administrador pelo menu Configurações.";
    }

    await sr.entities.SupportMessage.create({
      created_by_id: user.id,
      conversation_id: conversation.id,
      role: "assistant",
      content: reply,
    });

    const patch = { last_message_at: new Date().toISOString() };
    if (!conversation.title || conversation.title === "Nova conversa") {
      patch.title = data.message.slice(0, 60);
    }
    await sr.entities.SupportConversation.update(conversation.id, patch);

    return { ok: true, reply };
  });

export const deleteSupportConversation = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .inputValidator(z.object({ conversationId: z.string().min(1) }))
  .handler(async ({ context, data }) => {
    const conversation = await sr.entities.SupportConversation.get(data.conversationId).catch(() => null);
    if (!conversation) return { ok: false, message: "Conversa não encontrada." };
    if (conversation.created_by_id !== context.user.id && context.user.role !== "admin") {
      return { ok: false, message: "Você não pode excluir esta conversa." };
    }
    const messagesPage = await sr.entities.SupportMessage.list({
      sort: "-created_date",
      limit: 300,
      conversation_id: data.conversationId,
    });
    const messages = Array.isArray(messagesPage) ? messagesPage : messagesPage?.items || [];
    for (const m of messages) {
      await sr.entities.SupportMessage.delete(m.id);
    }
    await sr.entities.SupportConversation.delete(data.conversationId);
    return { ok: true, message: "Conversa excluída." };
  });