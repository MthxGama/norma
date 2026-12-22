import Link from "next/link";
import {
  ArrowUpRight,
  CalendarCheck2,
  Check,
  Clock,
  FileCheck2,
  FolderArchive,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { PACKAGES } from "@/lib/catalog";
import { PORTFOLIO_CASES } from "@/lib/portfolio";
import { FaqAccordion, type FaqItem } from "@/components/marketing/faq-accordion";
import { PortfolioVisualFrame } from "@/components/marketing/portfolio-card-visual";
import {
  PrimaryCtaLink,
  SectionTag,
  formatBrlFromCents,
} from "@/components/ui";
import { NormaLogo } from "@/components/ui/norma-logo";

const DIFFERENTIALS = [
  {
    code: "01",
    title: "Preço na vitrine",
    text: "Você sabe exatamente quanto vai investir e o que está incluso antes mesmo de falar conosco — sem propostas genéricas ou custos surpresa.",
    icon: ShieldCheck,
  },
  {
    code: "02",
    title: "Briefing antes da conversa",
    text: "O formulário técnico organiza suas referências e objetivos para que a reunião de alinhamento seja produtiva desde o primeiro minuto.",
    icon: FileCheck2,
  },
  {
    code: "03",
    title: "Entregáveis aplicáveis",
    text: "Arquivos organizados, manuais objetivos e sistemas visuais pensados para funcionar no digital e no impresso sem depender de nós para cada ajuste futuro.",
    icon: Layers,
  },
] as const;

const PROCESS_STEPS = [
  {
    step: "01",
    title: "Contratação direta",
    rule: "Pix imediato ou cartão",
    text: "Selecione o pacote ideal para o momento da sua empresa e conclua o pagamento online. Seu acesso à Área do Cliente é liberado automaticamente.",
  },
  {
    step: "02",
    title: "Briefing estruturado",
    rule: "Auto-save + referências",
    text: "Dentro do portal, você responde ao formulário específico do serviço contratado e envia suas referências visuais comentadas antes da chamada.",
  },
  {
    step: "03",
    title: "Reunião de alinhamento",
    rule: "45 a 60 min • Marco Zero",
    text: "Assim que o briefing é enviado, a agenda é destravada. Validamos expectativas e território visual; o prazo em dias úteis começa no dia útil seguinte.",
  },
  {
    step: "04",
    title: "Apresentação e entrega",
    rule: "SLA pausado na análise",
    text: "Você recebe a apresentação comentada na Área do Cliente, solicita ajustes dentro das rodadas previstas e baixa os arquivos finais abertos.",
  },
] as const;

const PORTAL_PILLARS = [
  {
    title: "Briefing dinâmico com auto-save",
    text: "Perguntas específicas para cada nível de identidade visual (Base, Essencial ou Branding Completo) com salvamento automático a cada resposta.",
    icon: FileCheck2,
  },
  {
    title: "Trava de agenda inteligente",
    text: "A agenda da reunião de alinhamento só destrava quando o briefing está completo — garantindo uma chamada focada em decisão, não em cadastro.",
    icon: CalendarCheck2,
  },
  {
    title: "SLA transparente e pausa na revisão",
    text: "O prazo só começa no dia útil após a reunião e congela automaticamente enquanto o projeto aguarda sua análise e aprovação.",
    icon: Clock,
  },
  {
    title: "Entrega segura em pasta estruturada",
    text: "Ao aprovar a entrega final, o pacote completo (.ZIP com vetores, exportações e manual em PDF) é liberado com link privado no portal.",
    icon: FolderArchive,
  },
] as const;

const DELIVERABLES_MARQUEE = [
  "Arquivos Vetoriais (.AI / .SVG / .EPS)",
  "Manual Completo da Marca (PDF)",
  "Logotipo + Variações Responsivas",
  "Paleta HEX • RGB • CMYK • Pantone",
  "Sistema Tipográfico Institucional",
  "Mockups Realistas de Aplicação",
  "Identidade Verbal e Tom de Voz",
  "Papelaria Corporativa Fechada",
  "Pitch Deck 12 Slides Mestres",
  "Entrega Prioritária Fast-Track",
] as const;

const DECISION_GUIDE = [
  {
    packageName: "Identidade Visual Base",
    slug: "identidade-base",
    priceCents: 120_000,
    criteria:
      "Se você está lançando agora ou validando o negócio e precisa de um logotipo profissional, paleta e tipografia coerentes com entrega rápida.",
  },
  {
    packageName: "Identidade Visual Essencial",
    slug: "identidade-visual",
    priceCents: 200_000,
    criteria:
      "Se você quer um sistema visual completo com variações responsivas, grafismos de apoio, mockups realistas e guia prático para aplicar em todos os canais.",
  },
  {
    packageName: "Branding & Identidade Completa",
    slug: "branding-completo",
    priceCents: 390_000,
    criteria:
      "Se você está mudando de patamar, entrando em um novo mercado ou precisa de estratégia, identidade verbal e universo visual completo no mesmo sistema.",
  },
] as const;

const FAQ_ITEMS: readonly FaqItem[] = [
  {
    question: "Quando o prazo de entrega começa a contar?",
    answer:
      "O cronograma em dias úteis começa no primeiro dia útil após a realização da nossa reunião de alinhamento. Isso garante que o tempo de produção seja usado integralmente na criação, sem pausas aguardando informações iniciais.",
  },
  {
    question: "Por que a reunião acontece só depois do briefing?",
    answer:
      "Para respeitar o seu tempo. Quando você responde ao formulário antes da chamada, chegamos à reunião com o cenário do seu negócio já estudado, usando os 45 a 60 minutos para aprofundar decisões e expectativas em vez de preencher cadastro ao vivo.",
  },
  {
    question: "E se eu precisar de mais ajustes além das revisões inclusas?",
    answer:
      "As duas rodadas consolidadas costumam ser suficientes porque partem de um alinhamento bem feito. Caso você deseje explorar alterações adicionais fora do combinado, cada rodada extra pode ser contratada diretamente pelo portal por um valor fixo transparente (15% do valor do pacote).",
  },
  {
    question: "Vocês criam o nome da empresa (Naming) ou fazem o registro no INPI?",
    answer:
      "Não. Os pacotes partem do princípio de que o nome da marca já está definido. O registro legal da marca junto ao INPI deve ser conduzido por um escritório especializado em propriedade intelectual após a aprovação da identidade.",
  },
  {
    question: "Vocês oferecem pacotes ou gestão de redes sociais?",
    answer:
      "Não. A Norma atua exclusivamente com sistemas de identidade visual e branding. Assim dedicamos 100% da nossa estrutura para construir marcas sólidas, entregando arquivos vetoriais e guias que dão autonomia total para sua equipe ou agência de conteúdo.",
  },
  {
    question: "Como recebo os arquivos finais?",
    answer:
      "Ao aprovar o projeto na Área do Cliente, você libera uma pasta estruturada com os arquivos vetoriais originais (.ai, .svg, .eps), versões exportadas para web e impressão (.png, .pdf), fontes indicadas e o manual da marca.",
  },
];

export default function HomePage() {
  return (
    <div className="relative">
      {/* =====================================================================
          01 / HERO — AR LIMPO + GLOW ATMOSFÉRICO + JANELA DO PORTAL
         ===================================================================== */}
      <section
        id="inicio"
        className="relative overflow-hidden bg-surface pt-28 pb-16 md:pt-36 md:pb-24"
      >
        {/* Glow suave inspirado na estética limpa da referência */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_75%_35%,rgba(31,188,207,0.16)_0%,transparent_58%),radial-gradient(ellipse_at_20%_25%,rgba(173,238,104,0.16)_0%,transparent_52%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-b from-transparent to-surface"
        />

        <div className="relative mx-auto max-w-[1180px] px-4 xl:px-0">
          {/* Bloco central de headline */}
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-white/85 px-3.5 py-1.5 font-mono text-[11px] font-medium tracking-[0.1em] text-muted uppercase shadow-xs backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-cyan" strokeWidth={1.75} />
              Norma — Sistemas de Marca
            </span>

            <h1 className="mt-6 text-[clamp(2.25rem,4.6vw,3.75rem)] leading-[1.08] font-bold tracking-[-0.03em] text-ink">
              Identidade visual e branding com escopo fechado, preço fixo e prazo
              claro.
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-muted md:text-lg">
              Sem reuniões comerciais intermináveis nem orçamentos que demoram
              semanas. Escolha um dos três pacotes, contrate direto pelo site e
              acompanhe cada etapa pelo seu portal.
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <PrimaryCtaLink href="#pacotes">Escolher pacote</PrimaryCtaLink>
              <a
                href="#como-funciona"
                className="inline-flex h-12 items-center justify-center rounded-full border border-border bg-white px-6 text-sm font-medium text-ink transition-colors hover:border-ink/40 hover:bg-surface-alt"
              >
                Entender o processo
              </a>
            </div>

            <p className="mt-6 font-mono text-[11px] text-subtle">
              Pagamento online (Pix ou cartão) • Área do Cliente imediata •
              Reunião de alinhamento inclusa
            </p>
          </div>

          {/* Janela emoldurada do Portal do Cliente Norma (Product Showcase) */}
          <div className="mx-auto mt-14 max-w-[1040px]">
            <div className="rounded-[28px] border border-white/80 bg-white/55 p-2.5 shadow-window backdrop-blur-md sm:p-3.5">
              <div className="overflow-hidden rounded-[20px] border border-border bg-bg">
                {/* Top bar da janela */}
                <div className="flex h-12 items-center justify-between border-b border-border bg-surface px-5">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-border" />
                      <span className="h-2.5 w-2.5 rounded-full bg-border" />
                      <span className="h-2.5 w-2.5 rounded-full bg-border" />
                    </div>
                    <span className="hidden rounded-full bg-surface-alt px-3 py-0.5 font-mono text-[11px] text-muted sm:inline">
                      norma.design/app/pedidos/identidade-visual
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-lime px-2.5 py-0.5 font-mono text-[10px] font-semibold text-ink uppercase">
                    <span className="h-1.5 w-1.5 rounded-full bg-ink" />
                    Área do Cliente
                  </span>
                </div>

                {/* Corpo da janela (Sidebar + Workspace) */}
                <div className="grid md:grid-cols-12">
                  {/* Sidebar do portal */}
                  <aside className="hidden border-r border-border bg-surface p-5 md:col-span-4 md:block lg:col-span-3">
                    <NormaLogo className="h-4 w-auto text-ink" />
                    <p className="mt-5 font-mono text-[10px] tracking-[0.12em] text-subtle uppercase">
                      Fluxo linear
                    </p>
                    <ul className="mt-3 space-y-1.5 text-xs">
                      {[
                        { label: "01 / Briefing", done: true },
                        { label: "02 / Agendar alinhamento", done: true },
                        { label: "03 / Reunião confirmada", done: true },
                        { label: "04 / Em produção", active: true },
                        { label: "05 / Análise e ajustes", done: false },
                        { label: "06 / Entrega final (.ZIP)", done: false },
                      ].map((st) => (
                        <li
                          key={st.label}
                          className={`flex items-center justify-between rounded-[10px] px-3 py-2 font-medium ${
                            st.active
                              ? "bg-[#d4faf8] font-semibold text-ink"
                              : st.done
                                ? "text-ink"
                                : "text-subtle"
                          }`}
                        >
                          <span>{st.label}</span>
                          {st.done && (
                            <Check
                              className="h-3.5 w-3.5 text-ink"
                              strokeWidth={2}
                            />
                          )}
                        </li>
                      ))}
                    </ul>
                  </aside>

                  {/* Área principal do workspace */}
                  <div className="p-6 md:col-span-8 lg:col-span-9">
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
                      <div>
                        <span className="inline-flex rounded-full bg-[#d4faf8] px-3 py-0.5 font-mono text-[10px] font-semibold text-ink uppercase">
                          04 / EM PRODUÇÃO
                        </span>
                        <h2 className="mt-2 text-lg font-bold text-ink">
                          Identidade Visual Essencial — Atelier Vértice
                        </h2>
                        <p className="mt-0.5 text-xs text-muted">
                          Reunião concluída • Previsão oficial em 10 dias úteis
                        </p>
                      </div>
                      <div className="rounded-[14px] border border-border bg-surface px-4 py-2.5 text-right tabular-nums">
                        <p className="font-mono text-[10px] text-subtle uppercase">
                          Prazo garantido
                        </p>
                        <p className="text-sm font-bold text-ink">
                          10 dias úteis
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 grid gap-4 sm:grid-cols-3">
                      <div className="rounded-[16px] border border-border bg-surface p-4">
                        <p className="font-mono text-[10px] text-subtle uppercase">
                          Briefing
                        </p>
                        <p className="mt-1.5 text-sm font-semibold text-ink">
                          Enviado e validado
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          Referências comentadas e sliders salvos
                        </p>
                      </div>

                      <div className="rounded-[16px] border border-border bg-surface p-4">
                        <p className="font-mono text-[10px] text-subtle uppercase">
                          Revisões inclusas
                        </p>
                        <p className="mt-1.5 text-sm font-semibold text-ink tabular-nums">
                          0 de 2 usadas
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          SLA congela durante sua análise
                        </p>
                      </div>

                      <div className="rounded-[16px] border border-border bg-surface p-4">
                        <p className="font-mono text-[10px] text-subtle uppercase">
                          Pacote final (.ZIP)
                        </p>
                        <p className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-ink">
                          <Lock className="h-3.5 w-3.5 text-muted" strokeWidth={1.75} />
                          Liberado na aprovação
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          Vetores, PNG/PDF e Guia da Marca
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          02 / POR QUE A NORMA — PROBLEMA VS. CLAREZA
         ===================================================================== */}
      <section
        id="por-que"
        className="scroll-mt-20 border-t border-border bg-surface py-20 md:py-28"
      >
        <div className="mx-auto max-w-[1180px] px-4 xl:px-0">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-6">
              <SectionTag>02 / POR QUE A NORMA</SectionTag>
              <h2 className="mt-3 text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.15] font-bold tracking-[-0.025em] text-ink">
                Contratar design não precisa ser uma caixa-preta.
              </h2>
            </div>
            <p className="text-base leading-relaxed text-muted lg:col-span-6">
              No modelo tradicional, você pede um orçamento, espera dias por uma
              proposta genérica, descobre custos extras no meio do caminho e perde
              semanas tentando explicar o que precisa por mensagens soltas. A
              Norma funciona como um produto bem projetado.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {DIFFERENTIALS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.code}
                  className="rounded-[24px] border border-border bg-bg p-7 transition-colors hover:border-ink/25"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-[14px] border border-border bg-surface text-ink">
                      <Icon className="h-5 w-5" strokeWidth={1.75} />
                    </span>
                    <span className="font-mono text-xs text-subtle tabular-nums">
                      {item.code}
                    </span>
                  </div>
                  <h3 className="mt-6 text-lg font-bold tracking-[-0.015em] text-ink">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted">
                    {item.text}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          03 / COMO FUNCIONA — 4 PASSOS LINEARES
         ===================================================================== */}
      <section
        id="como-funciona"
        className="dot-grid scroll-mt-20 border-t border-border bg-bg py-20 md:py-28"
      >
        <div className="mx-auto max-w-[1180px] px-4 xl:px-0">
          <div className="max-w-2xl">
            <SectionTag>03 / COMO FUNCIONA</SectionTag>
            <h2 className="mt-3 text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.15] font-bold tracking-[-0.025em] text-ink">
              Do checkout à entrega final em quatro passos.
            </h2>
            <p className="mt-3 text-base text-muted">
              Um fluxo linear sem atalhos: cada etapa valida a anterior para que o
              tempo de produção vá 100% para a criação da sua marca.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {PROCESS_STEPS.map((item) => (
              <div
                key={item.step}
                className="flex flex-col justify-between rounded-[24px] border border-border bg-surface p-7 shadow-xs"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-ink font-mono text-xs font-semibold text-white tabular-nums">
                      {item.step}
                    </span>
                    <span className="rounded-full bg-surface-alt px-3 py-1 font-mono text-[10px] font-medium text-muted">
                      {item.rule}
                    </span>
                  </div>
                  <h3 className="mt-6 text-lg font-bold tracking-[-0.015em] text-ink">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted">
                    {item.text}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          04 / O PORTAL — ILHA ESCURA ARREDONDADA DE ALTO CONTRASTE
         ===================================================================== */}
      <div className="bg-bg px-3 py-4 md:px-6">
        <section
          id="portal"
          className="scroll-mt-20 overflow-hidden rounded-[32px] bg-ink py-24 text-white md:py-32"
        >
          <div className="mx-auto max-w-[1180px] px-4 xl:px-0">
            <div className="mx-auto max-w-2xl text-center">
              <SectionTag light>04 / O ECOSSISTEMA NORMA</SectionTag>
              <h2 className="mt-4 text-[clamp(1.875rem,3.4vw,2.75rem)] leading-[1.12] font-bold tracking-[-0.025em] text-white">
                Tudo o que move o seu projeto de marca, conectado.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-white/65">
                Chega de arquivos perdidos no WhatsApp, prazos indefinidos e
                feedbacks espalhados em áudios. A Norma entrega processo de
                software com direção criativa de estúdio.
              </p>
            </div>

            <div className="mt-14 grid gap-5 md:grid-cols-2">
              {PORTAL_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.title}
                    className="rounded-[24px] border border-white/10 bg-white/[0.04] p-7 transition-colors hover:border-white/20 hover:bg-white/[0.06]"
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-[14px] border border-white/10 bg-white/[0.06] text-lime">
                      <Icon className="h-5 w-5" strokeWidth={1.75} />
                    </span>
                    <h3 className="mt-5 text-lg font-bold text-white">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-white/65">
                      {pillar.text}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Marquee suave dos entregáveis e formatos */}
            <div className="mt-16 border-t border-white/10 pt-10">
              <p className="text-center font-mono text-[11px] tracking-[0.14em] text-white/45 uppercase">
                Entregáveis prontos para uso real no digital e no impresso
              </p>
              <div className="marquee-viewport mt-5">
                <div className="marquee-track">
                  {[0, 1].map((dup) => (
                    <div
                      key={dup}
                      aria-hidden={dup === 1}
                      className="flex flex-none items-center gap-3 pr-3"
                    >
                      {DELIVERABLES_MARQUEE.map((tag) => (
                        <span
                          key={`${dup}-${tag}`}
                          className="whitespace-nowrap rounded-full border border-white/12 bg-white/[0.05] px-4 py-2 text-xs font-medium text-white/80"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* =====================================================================
          05 / PORTFÓLIO & PROVA REAL (3 CAMPOS EM DESTAQUE + ACERVO)
         ===================================================================== */}
      <section
        id="portfolio"
        className="scroll-mt-20 border-b border-border bg-surface py-24 md:py-32"
      >
        <div className="mx-auto max-w-[1180px] px-4 xl:px-0">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <SectionTag>05 / PORTFÓLIO & PROVA REAL</SectionTag>
              <h2 className="mt-3 text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.15] font-bold tracking-[-0.025em] text-ink">
                Projetos estruturados com o método Norma.
              </h2>
              <p className="mt-3 text-base text-muted">
                Veja como cada pacote de identidade visual se traduz em marcas
                consistentes, aplicáveis e prontas para escalar.
              </p>
            </div>

            <Link
              href="/portfolio"
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-border bg-bg px-5 text-xs font-semibold text-ink transition-colors hover:border-ink/40 hover:bg-surface-alt"
            >
              <span>Ver todos os materiais</span>
              <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          </div>

          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {PORTFOLIO_CASES.map((project) => (
              <Link
                key={project.slug}
                href={`/portfolio/${project.slug}`}
                className="group flex flex-col justify-between overflow-hidden rounded-[24px] border border-border bg-bg transition-all duration-200 hover:border-ink/40 hover:shadow-floating"
              >
                <div>
                  <PortfolioVisualFrame
                    title={project.client}
                    subtitle={`${project.sector} • ${project.year}`}
                    image={project.coverImage}
                    palette={project.palette}
                    badge={project.packageLabel}
                  />
                  <div className="p-6">
                    <div className="flex items-center justify-between font-mono text-[11px] text-muted tabular-nums">
                      <span>PROJETO {project.index}</span>
                      <span>{project.deliveryDays} dias úteis</span>
                    </div>
                    <h3 className="mt-2.5 text-lg font-bold tracking-[-0.02em] text-ink">
                      {project.client}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted">
                      {project.summary}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-border bg-surface px-6 py-4 text-xs font-semibold text-ink">
                  <span>Ver materiais do case ({project.materials.length})</span>
                  <ArrowUpRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    strokeWidth={1.75}
                  />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          06 / PACOTES DE ESCOPO FECHADO + GUIA DE DECISÃO
         ===================================================================== */}
      <section
        id="pacotes"
        className="scroll-mt-20 bg-bg py-24 md:py-32"
      >
        <div className="mx-auto max-w-[1180px] px-4 xl:px-0">
          <div className="mx-auto max-w-2xl text-center">
            <SectionTag>06 / PACOTES E INVESTIMENTO</SectionTag>
            <h2 className="mt-3 text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.15] font-bold tracking-[-0.025em] text-ink">
              Três soluções fechadas. Escolha a estrutura que o seu negócio
              precisa hoje.
            </h2>
          </div>

          <div className="mt-14 grid gap-6 lg:grid-cols-3">
            {PACKAGES.map((pkg) => {
              const isFeatured = Boolean(pkg.highlight);
              return (
                <article
                  key={pkg.slug}
                  className={`flex flex-col justify-between rounded-[28px] border p-8 transition-all duration-200 ${
                    isFeatured
                      ? "border-ink bg-ink text-white shadow-window"
                      : "border-border bg-surface text-ink"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-mono text-[11px] font-medium tracking-[0.1em] uppercase tabular-nums ${
                          isFeatured ? "text-white/60" : "text-muted"
                        }`}
                      >
                        Pacote {pkg.code}
                      </span>
                      {isFeatured ? (
                        <span className="rounded-full bg-lime px-3 py-1 font-mono text-[10px] font-semibold text-ink uppercase">
                          {pkg.highlight}
                        </span>
                      ) : (
                        <span className="rounded-full bg-surface-alt px-3 py-1 font-mono text-[10px] font-medium text-muted uppercase">
                          Escopo fixo
                        </span>
                      )}
                    </div>

                    <h3 className="mt-4 text-2xl font-bold tracking-[-0.02em]">
                      {pkg.name}
                    </h3>
                    <p
                      className={`mt-1.5 text-sm ${
                        isFeatured ? "text-white/70" : "text-muted"
                      }`}
                    >
                      {pkg.conceptualProposal}
                    </p>

                    <div
                      className={`mt-6 border-y py-5 ${
                        isFeatured ? "border-white/12" : "border-border"
                      }`}
                    >
                      <p className="text-4xl font-bold tracking-[-0.03em] tabular-nums">
                        {formatBrlFromCents(pkg.basePriceCents)}
                      </p>
                      <p
                        className={`mt-2 font-mono text-xs tabular-nums ${
                          isFeatured ? "text-white/70" : "text-muted"
                        }`}
                      >
                        {pkg.businessDaysSla} dias úteis após reunião •{" "}
                        {pkg.hasTwoPhases
                          ? "2 estratégia + 2 visual"
                          : "Até 2 revisões"}
                      </p>
                    </div>

                    <ul className="mt-6 space-y-3">
                      {pkg.deliverables.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 text-sm leading-snug"
                        >
                          <span
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                              isFeatured
                                ? "bg-lime text-ink"
                                : "bg-surface-alt text-ink"
                            }`}
                          >
                            <Check className="h-3 w-3" strokeWidth={2.25} />
                          </span>
                          <span
                            className={
                              isFeatured ? "text-white/90" : "text-ink-soft"
                            }
                          >
                            {item}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-8 pt-2">
                    <Link
                      href={`/checkout/${pkg.slug}`}
                      className={`group relative flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-full text-sm font-semibold transition-all duration-200 hover:scale-[1.01] ${
                        isFeatured
                          ? "border border-white/70 bg-cta text-ink shadow-floating hover:bg-accent-hover"
                          : "border border-ink bg-ink text-white hover:bg-ink-soft"
                      }`}
                    >
                      {isFeatured && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-4 top-0.5 h-1/2 rounded-full bg-gradient-to-b from-white/70 to-transparent"
                        />
                      )}
                      <span className="relative">Contratar {pkg.name}</span>
                      <ArrowUpRight
                        className="relative h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        strokeWidth={1.75}
                      />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Exclusões explícitas */}
          <div className="mt-6 rounded-[20px] border border-border bg-surface-alt px-6 py-4 text-xs leading-relaxed text-muted">
            <strong className="font-semibold text-ink">
              Exclusões explícitas (comuns a todos os pacotes):{" "}
            </strong>
            Foco 100% em Identidade Visual e Branding. Não fazem parte do escopo:
            criação de nome (naming), pesquisa ou registro de marca no INPI,
            pacotes ou gestão de redes sociais, redação de legendas/calendário
            editorial, produção fotográfica, programação de sites, impressão
            física e compra de licenças pagas de fontes ou bancos de imagem.
          </div>

          {/* Guia Rápido de Decisão */}
          <div className="mt-16 rounded-[28px] border border-border bg-surface p-8 md:p-10">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <SectionTag>GUIA RÁPIDO DE DECISÃO</SectionTag>
                <h3 className="mt-2 text-2xl font-bold tracking-[-0.02em] text-ink">
                  Não tem certeza de qual escolher?
                </h3>
              </div>
              <span className="text-xs text-muted">
                Escolha conforme o momento atual do seu negócio
              </span>
            </div>

            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {DECISION_GUIDE.map((item) => (
                <Link
                  key={item.slug}
                  href={`/checkout/${item.slug}`}
                  className="group flex flex-col justify-between rounded-[20px] border border-border bg-bg p-6 transition-all duration-200 hover:border-ink/35"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-base font-bold text-ink">
                        {item.packageName}
                      </p>
                      <span className="font-mono text-xs font-semibold text-muted tabular-nums">
                        {formatBrlFromCents(item.priceCents)}
                      </span>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-muted">
                      {item.criteria}
                    </p>
                  </div>
                  <span className="mt-5 inline-flex items-center gap-1 font-mono text-xs font-semibold text-ink group-hover:underline">
                    Ir para checkout
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          07 / FAQ EM 2 COLUNAS
         ===================================================================== */}
      <section
        id="duvidas"
        className="scroll-mt-20 border-t border-border bg-surface py-24 md:py-32"
      >
        <div className="mx-auto grid max-w-[1180px] gap-12 px-4 lg:grid-cols-12 xl:px-0">
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-28">
              <SectionTag>07 / PERGUNTAS FREQUENTES</SectionTag>
              <h2 className="mt-3 text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.15] font-bold tracking-[-0.025em] text-ink">
                Dúvidas comuns antes de contratar.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-muted">
                Transparência total sobre prazos, revisões, entregas e limites de
                escopo antes mesmo do clique no checkout.
              </p>

              <div className="mt-8 rounded-[20px] border border-border bg-bg p-6">
                <p className="text-sm font-bold text-ink">
                  Quer ler todas as cláusulas contratuais?
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">
                  Política de revisões, reagendamento (12h), aprovação tácita (10
                  dias úteis), reembolso e propriedade intelectual.
                </p>
                <Link
                  href="/termos"
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-ink underline underline-offset-4 hover:text-muted"
                >
                  Ler Termos de Contratação
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Link>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <FaqAccordion items={FAQ_ITEMS} />
          </div>
        </div>
      </section>

      {/* =====================================================================
          FECHAMENTO CENTRALIZADO (ESTILO LIMPO + GLOW SUAVE)
         ===================================================================== */}
      <section
        id="comece"
        className="relative overflow-hidden border-t border-border bg-bg px-4 py-28 text-center md:py-40"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_60%,rgba(173,238,104,0.22)_0%,transparent_55%)]"
        />
        <div className="relative mx-auto max-w-3xl">
          <SectionTag>PRONTO PARA COMEÇAR</SectionTag>
          <h2 className="mt-4 text-[clamp(2rem,4vw,3.25rem)] leading-[1.1] font-bold tracking-[-0.03em] text-ink">
            Estrutura visual clara para o próximo passo do seu negócio.
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-base text-muted">
            Escolha o pacote, garanta sua vaga na agenda de produção e comece o
            briefing hoje mesmo.
          </p>
          <div className="mt-9 flex justify-center">
            <PrimaryCtaLink href="#pacotes">
              Ver pacotes e contratar
            </PrimaryCtaLink>
          </div>
        </div>
      </section>
    </div>
  );
}
