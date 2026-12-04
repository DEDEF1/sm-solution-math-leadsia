# SM Solution Math Leads

CRM de captação e gestão de leads para vender a outras empresas. Feito com
TanStack Start (React 19), Tailwind CSS 4 e Lovable Cloud (banco de dados,
login e IA).

Contato de suporte do produto: **soluctionmath@gmail.com** e
WhatsApp **(11) 93915-7368**.

## O que tem dentro

| Rota | Tela |
| --- | --- |
| `/login`, `/register`, `/forgot-password`, `/reset-password` | entrada, cadastro e troca de senha |
| `/dashboard` | painel com os números e o valor das negociações |
| `/funil` | funil de vendas, arrasta o lead entre as etapas |
| `/clientes` | carteira de clientes e valor dos contratos |
| `/tarefas` | tarefas e lembretes, as atrasadas ficam em vermelho |
| `/available-leads`, `/my-leads`, `/all-leads` | leads disponíveis, seus e a lista completa |
| `/leads/:id` | página do lead: dados, histórico, WhatsApp e valores |
| `/team` | funcionários (o administrador promove e remove) |
| `/activities` | histórico de atividades |
| `/reports` | relatórios |
| `/agent` | agente que busca empresas no OpenStreetMap |
| `/support` | suporte com IA |
| `/settings` | configurações e contato de suporte |

## Como rodar

Pré-requisitos: Node.js 20+ e npm (ou Bun).

```sh
npm install
cp .env.example .env   # preencha as variáveis
npm run dev            # abre em http://localhost:8080
```

Outros comandos:

```sh
npm run build          # gera a versão de produção
npm test               # roda os testes (regras do CRM e rotas)
npm run lint           # checagem de código
```

## Banco de dados

O schema completo está em `drizzle/migrations/0000_create_leads_crm_schema.sql`
(tabelas, permissões e as regras de quem é administrador). Rode esse arquivo no
seu banco antes de criar o primeiro usuário.

Regras já prontas:

- A **primeira conta cadastrada vira administrador**; as seguintes entram como
  funcionário.
- Papéis ficam na tabela `public.user_roles` (`admin` / `user`).
- Todas as tabelas têm RLS ligado: o navegador não lê nada direto, tudo passa
  pelas funções do servidor em `src/lib/*.functions.js`.

## Login

E-mail e senha, ou conta Google. Para o Google funcionar fora do Lovable,
cadastre a URL do seu app como origem autorizada e como redirecionamento
de login no provedor.

## Subindo no GitHub

```sh
git init
git add .
git commit -m "SM Solution Math Leads"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/sm-solution-math-leads.git
git push -u origin main
```

O arquivo `.gitignore` já deixa de fora `node_modules`, a pasta de build e o
`.env` — assim nenhuma chave de acesso vai parar no repositório.

## Estrutura

```
src/
  routes/          telas (uma por endereço)
  components/      peças de interface, inclusive o funil e as tarefas
  lib/             funções do servidor e regras do CRM (crm-rules.js)
  integrations/    acesso ao banco e ao login
  assets/          logo
drizzle/migrations/  criação do banco
```
