# Fintax Design System & UI Implementation Guide

> **Instrução para o Agente (Antigravity):** Utilize este documento como fonte única da verdade (*Single Source of Truth*) ao criar ou refatorar interfaces, estilos, layouts e componentes neste projeto web. Respeite estritamente os tokens de cor, raios de borda, efeitos de vidro (*glassmorphism*) e a estrutura modular em Bento Grid descritos abaixo.

---

## 1. Visão Geral e Estética

* **Identidade:** Fintech / Consultoria Tributária moderna, confiável e acessível.
* **Tema Base:** Dark mode profundo (`#001F3E`) contrastando com cards modulares claros, gradientes vibrantes em verde-lima/ciano e superfícies translúcidas.
* **Layout Principal:** **Bento Grid** assimétrico com espaçamento generoso (`gap: 24px`) e cantos fortemente arredondados (`28px`).
* **Elementos Visuais:** Combinação de fotografia recortada, ilustrações 3D volumétricas suaves, selos circulares com texto curvo e ícones lineares (*outline*).

---

## 2. Design Tokens (CSS Variables)

Caso o projeto utilize CSS puro ou Tailwind CSS, configure estas variáveis no escopo `:root` (ex: `src/styles/tokens.css` ou `globals.css`):

```css
:root {
  /* === Core Brand Colors === */
  --color-brand-navy: #001F3E;       /* Maastricht Blue: Fundo principal dark, textos escuros, botões primários */
  --color-brand-denim: #0F69C5;      /* Denim Blue: Cards de destaque secundários e elementos da marca */
  --color-brand-cyan: #1FBCCF;       /* Ball Blue: Acentos vibrantes, fundo de avatares e transição de gradiente */
  --color-brand-lime: #ADEE68;       /* Lime Green: CTAs de alta atenção, balões ativos, timers e símbolos '+' */

  /* === Neutrals & Surfaces === */
  --color-surface-white: #FFFFFF;    /* Cards de KPIs, botões de controle de chamada e superfícies claras */
  --color-surface-muted: #F4F7FA;    /* Áreas neutras de apoio */
  --color-text-primary: #001F3E;     /* Texto principal sobre fundos claros/lima */
  --color-text-inverse: #FFFFFF;     /* Texto principal sobre fundos escuros/azuis */
  --color-text-muted-light: rgba(255, 255, 255, 0.75);

  /* === Glassmorphism === */
  --color-glass-light: rgba(255, 255, 255, 0.25);
  --color-glass-dark: rgba(0, 31, 62, 0.45);
  --border-glass: 1px solid rgba(255, 255, 255, 0.35);
  --blur-glass: blur(12px);

  /* === Gradients === */
  --gradient-hero: linear-gradient(135deg, #ADEE68 0%, #D9F7BE 45%, #FFFFFF 100%);
  --gradient-accent: linear-gradient(135deg, #ADEE68 0%, #1FBCCF 100%);
  --gradient-brand: linear-gradient(135deg, #1FBCCF 0%, #0F69C5 55%, #001F3E 100%);

  /* === Typography === */
  --font-sans: 'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  --text-display: clamp(2.125rem, 4vw, 3rem);   /* 34px -> 48px */
  --text-h2: clamp(1.5rem, 2.5vw, 2rem);        /* 24px -> 32px */
  --text-kpi: clamp(1.75rem, 3vw, 2.25rem);     /* 28px -> 36px */
  --text-body: 1rem;                            /* 16px */
  --text-label: 0.875rem;                       /* 14px */
  --text-caption: 0.6875rem;                    /* 11px */

  /* === Spacing & Layout === */
  --grid-max-width: 1280px;
  --grid-gap: 24px;
  --card-padding: 32px;

  /* === Border Radius === */
  --radius-card: 28px;
  --radius-inner: 16px;
  --radius-pill: 9999px;
}
```

### Configuração Rápida para Tailwind CSS (Opcional)

Se o projeto usar Tailwind CSS, estenda o tema com estas chaves:

* **Colors:** `navy: '#001F3E'`, `denim: '#0F69C5'`, `cyan: '#1FBCCF'`, `lime: '#ADEE68'`
* **Border Radius:** `card: '28px'`, `inner: '16px'`
* **Font Family:** `sans: ['Plus Jakarta Sans', 'Inter', 'sans-serif']`

---

## 3. Tipografia e Regras de Texto

* **Fonte Principal:** Importar `Plus Jakarta Sans` (pesos `400`, `500`, `600`, `700`) via Google Fonts. Fallback: `Inter`, `sans-serif`.
* **Números e Métricas:** Sempre aplicar `font-variant-numeric: tabular-nums;` em cronômetros (ex: `00:08:43`) e indicadores numéricos (ex: `200K+`, `740+`).
* **Hierarquia:**
  * **Display Hero:** `700` (Bold), `line-height: 1.10`, `letter-spacing: -0.025em`.
  * **H2 / Títulos de Card:** `700` (Bold), `line-height: 1.20`, `letter-spacing: -0.02em`.
  * **Body:** `400` (Regular), `line-height: 1.50`.
  * **Badges / Botões:** `600` (SemiBold), `line-height: 1.20`.
  * **Micro Stamp (Selos):** `11px`, `600` (SemiBold), `uppercase`, `letter-spacing: 0.12em`.

---

## 4. Arquitetura de Layout (Bento Grid)

1. **Background Global:** Toda a página/viewport deve usar `background-color: var(--color-brand-navy)` (`#001F3E`) por padrão.
2. **Container:** Largura máxima de `1280px`, centralizado, com padding lateral de `24px`.
3. **Grid:** CSS Grid de `12 colunas` no desktop (`grid-template-columns: repeat(12, 1fr)`), `gap: 24px` (reduzir para `16px` ou `20px` no mobile).
4. **Cards:** Todos os módulos principais devem possuir `border-radius: var(--radius-card)` (`28px`), `overflow: hidden` e padding interno entre `28px` e `36px`. Evite sombras projetadas pesadas (`box-shadow`); a separação visual ocorre pelo contraste de cor entre o fundo `#001F3E` e os cards.

---

## 5. Especificação de Componentes

Ao gerar componentes React/Vue/HTML, siga estes padrões visuais:

### A. Botões e Controles
* **Botão CTA Primário (Pill):**
  * Fundo `#001F3E`, texto `#FFFFFF` (`14px`, SemiBold), `padding: 12px 24px`, `border-radius: 9999px`.
  * *Variante com Ícone Destacado:* Ao lado direito da pílula escura, adicione um círculo separado de `40px × 40px` com fundo `#ADEE68` e ícone interno em `#001F3E`.
* **Controles Circulares de Chamada (Call Controls):**
  * Botões redondos (`52px × 52px`), fundo `#FFFFFF`, ícone central em `#001F3E` (`20px`, stroke `1.75px`).
* **Badges de App Store / Google Play:**
  * Fundo `#001F3E`, `border-radius: 12px`, borda `1px solid rgba(255, 255, 255, 0.15)`, layout flex horizontal com ícone branco (`20px`) e duas linhas de texto (`10px` regular + `15px` semibold).

### B. Cards Especializados
* **Hero Value Card:**
  * Fundo `var(--gradient-hero)`.
  * Título grande à esquerda/topo em `#001F3E`.
  * Rodapé dividido com link/domínio à esquerda (`14px` semibold) e parágrafo descritivo curto à direita (`14px` regular).
* **Card de Consulta / Chamada Ativa:**
  * Fundo `#0F69C5` (`--color-brand-denim`), conteúdo centralizado em coluna.
  * Avatar circular de `112px` com fundo sólido `#1FBCCF` (`--color-brand-cyan`).
  * Nome do consultor em `#FFFFFF` (`28px–32px` Bold) e cargo em `rgba(255, 255, 255, 0.75)`.
  * Timer em pílula (`padding: 8px 20px`, `border-radius: 9999px`, fundo `#ADEE68`, texto `#001F3E` tabular).
  * Linha inferior com 3 controles circulares brancos (expandir, microfone, encerrar chamada).
* **Widget de Chat Flutuante (Glassmorphism):**
  * Container sobre imagem com `background: rgba(255, 255, 255, 0.25)`, `backdrop-filter: blur(12px)`, `border: 1px solid rgba(255, 255, 255, 0.35)`, `border-radius: 24px`, `padding: 20px`.
  * Cabeçalho com avatar pequeno (`40px`), indicador de status online verde-lima, nome em `#FFFFFF` e cargo em branco translúcido.
  * *Balão de mensagem recebida:* Fundo `#ADEE68`, texto `#001F3E`, `border-radius: 16px 16px 16px 4px`, `padding: 10px 16px`.
  * *Barra de input:* Fundo `rgba(0, 31, 62, 0.45)`, `border-radius: 9999px`, texto placeholder `rgba(255, 255, 255, 0.7)`, botão de envio circular (`36px`) em `#001F3E` com ícone de seta diagonal (`↗`).
* **Card de Métricas (KPI Box):**
  * Fundo `#FFFFFF`, `border-radius: 20px`, `padding: 20px 24px`.
  * Grid interno de 2 colunas para métricas lado a lado.
  * Número principal em `#001F3E` (`32px–36px` Bold) com o sinal `+` estilizado em `#ADEE68`. Legenda inferior em `#001F3E` (`13px` SemiBold).

### C. Elementos Decorativos
* **Selo Circular (Rotating/Curved Stamp):**
  * Círculo de `88px × 88px` com `background: var(--gradient-accent)`.
  * Texto curvado em SVG (`<textPath>`) acompanhando a borda interna em caixa alta (`#001F3E`, `11px`, tracking alto) e ícone de seta central (`20px`).

---

## 6. Diretrizes de Implementação para o Código

* **Ícones:** Utilize exclusivamente bibliotecas de ícones lineares limpos como `lucide-react` com `strokeWidth={1.75}`.
* **Acessibilidade:** Garanta contraste WCAG AA. Nunca coloque texto branco sobre `#ADEE68` (Lime Green); sobre verde-lima, utilize sempre `#001F3E` (Maastricht Blue).
* **Responsividade:** No mobile (`< 768px`), converta o Bento Grid de 12 colunas em uma pilha vertical (`grid-template-columns: 1fr`), mantendo o `border-radius: 24px` e o espaçamento consistente.
* **Animações Sutis:** Adicione transições suaves (`transition: all 0.2s ease`) em botões (`hover:scale-[1.02]`) e rotação lenta opcional (`animate-spin` com duração de `20s`) apenas no texto SVG dos selos circulares.