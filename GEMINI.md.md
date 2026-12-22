# GEMINI.md — Diretrizes Permanentes do Projeto (Norma)

## 1. Visão Geral do Projeto
- **Nome da Marca:** Norma (assinatura institucional: `Norma — Sistemas de Marca` ou `Norma Design`).
- **Modelo de Negócio:** Agência 100% online produtizada (*Design-as-a-Product*). Venda direta pelo site de apenas **3 pacotes de escopo fechado e preço fixo**, sem orçamentos personalizados e sem negociação comercial prévia.
- **Idioma e Localização:** Português do Brasil (`pt-BR`), moeda em Real (`BRL`), fuso horário padrão `America/Sao_Paulo` (Horário de Brasília).

## 2. Stack Tecnológica Obrigatória
- **Framework Front-end & API:** Next.js (App Router), React, TypeScript.
- **Estilização:** Tailwind CSS.
- **Banco de Dados, Auth e Storage:** Supabase (PostgreSQL com Row Level Security ativo em todas as tabelas, autenticação via Magic Link / OTP por e-mail e buckets privados).
- **Agendamento:** Cal.com embutido via embed/API com webhooks sincronizados.
- **Pagamentos:** Gateway brasileiro com suporte a Pix (baixa imediata) e Cartão de Crédito (Asaas, Pagar.me ou Stripe) via webhooks.
- **E-mails Transacionais:** Resend (ou equivalente SMTP/API).

## 3. Direção Visual e Tom de Voz (UI/UX)
- **Estética:** Inspirada no Estilo Tipográfico Internacional (design suíço) e manuais técnicos editoriais.
- **Layout:** Grid aparente e modular, uso intencional de linhas divisórias finas (`hairlines` de 1px), blocos bem delimitados, etiquetas de etapa em caixa alta (`01 / BRIEFING`, `02 / ALINHAMENTO`) e respiro visual amplo.
- **Tipografia:** Fonte sem serifa neo-grotesca ou geométrica limpa (ex.: Inter, Geist ou Google Sans) para títulos e leitura, combinada com fonte monoespaçada (ex.: JetBrains Mono ou Geist Mono) para preços, prazos em dias úteis, tags de entregáveis e badges de status.
- **Cores:** Base neutra de alto contraste (fundo off-white técnico `#F8F8F6` / superfície `#FFFFFF` e texto grafite/preto profundo `#111111`) com **uma única cor de destaque funcional** (ex.: laranja técnico ou azul cobalto) reservada para CTAs primários e indicadores de progresso ativo.
- **Tom de Voz:** Editorial, técnico, direto, sem clichês publicitários, sem promessas exageradas e sem jargões vazios.

## 4. Regras de Negócio e Travas Inegociáveis (Máquina de Estados)
Nunca implemente atalhos que violem a sequência linear do pedido:
1. **Fluxo linear obrigatório:** `awaiting_briefing` -> `ready_to_schedule` -> `meeting_scheduled` -> `in_production` -> `awaiting_review` -> `completed`.
2. **Trava de Agenda:** O componente de agendamento do Cal.com **não pode ser exibido nem acessado** enquanto `briefings.status !== 'submitted'`.
3. **Auto-save e Validação de Briefing:** O formulário de briefing salva rascunhos automaticamente (`draft`). No envio (`submitted`), toda referência visual exigida deve conter justificativa textual obrigatória (mínimo de 25 caracteres por item). Após `submitted`, o briefing torna-se somente leitura para o cliente.
4. **Marco Zero do Prazo (SLA):** O prazo de entrega em dias úteis (`business_days_sla`) **nunca** começa no pagamento; começa no primeiro dia útil após o admin marcar a reunião de alinhamento como `completed`.
5. **Pausa de SLA na Revisão:** Enquanto `orders.status === 'awaiting_review'`, a contagem de dias úteis fica congelada até o cliente aprovar ou enviar a rodada consolidada de revisão.
6. **Limite de Revisões:** Máximo de 2 rodadas inclusas por etapa. Ao atingir o limite (`revisions_used >= revisions_included`), o portal bloqueia novas solicitações gratuitas e exibe o checkout de **Rodada Extra (+15% do valor base do pacote e +2 dias úteis)**.
7. **Regra de Duas Fases no Pacote 03 (Branding Completo):** O Pacote 03 possui duas etapas sequenciais (`current_phase = 'strategy'` seguida de `'visual'`), cada uma com até 2 rodadas de revisão próprias. Aprovar `'strategy'` transiciona o pedido para `'visual'` e reseta `revisions_used = 0`.
8. **Segurança de Arquivos:** Arquivos finais (`final-packages`) só geram URL assinada de download quando `orders.status === 'completed'`.

## 5. Convenções de Código
- Separe as rotas em três grupos claros: público (`/` e `/checkout/[slug]`), portal do cliente (`/app/...`) e painel operacional do estúdio (`/admin/...`).
- Valide todos os payloads de formulários e webhooks no servidor usando **Zod**.
- Nunca exponha chaves de serviço (`SUPABASE_SERVICE_ROLE_KEY`, segredos de webhook) no cliente.
- Toda transição de status crítica deve ser idempotente e registrar timestamps auditáveis no banco.