import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check } from "lucide-react";
import { getPackageBySlug } from "@/lib/catalog";
import { getPortfolioCaseBySlug, PORTFOLIO_CASES } from "@/lib/portfolio";
import { PortfolioVisualFrame } from "@/components/marketing/portfolio-card-visual";
import {
  PrimaryCtaLink,
  SectionTag,
  formatBrlFromCents,
} from "@/components/ui";

interface PortfolioCasePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return PORTFOLIO_CASES.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({
  params,
}: PortfolioCasePageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = getPortfolioCaseBySlug(slug);
  return {
    title: project ? `${project.client} — Portfólio` : "Projeto não encontrado",
    description: project?.summary,
  };
}

export default async function PortfolioCasePage({
  params,
}: PortfolioCasePageProps) {
  const { slug } = await params;
  const project = getPortfolioCaseBySlug(slug);

  if (!project) {
    notFound();
  }

  const relatedPackage = getPackageBySlug(project.packageSlug);

  return (
    <article className="bg-bg pt-28 pb-24">
      <div className="mx-auto max-w-[1180px] space-y-14 px-4 xl:px-0">
        {/* Voltar + Cabeçalho do Case */}
        <header>
          <Link
            href="/portfolio"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-xs font-medium text-muted transition-colors hover:border-ink/40 hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            Todos os projetos e materiais
          </Link>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <span className="rounded-full bg-lime px-3 py-1 font-mono text-[11px] font-semibold text-ink uppercase">
              {project.packageLabel}
            </span>
            <span className="rounded-full border border-border bg-surface px-3 py-1 font-mono text-[11px] text-muted tabular-nums">
              Entregue em {project.deliveryDays} dias úteis
            </span>
            <span className="rounded-full border border-border bg-surface px-3 py-1 font-mono text-[11px] text-muted">
              {project.location} • {project.year}
            </span>
          </div>

          <h1 className="mt-4 max-w-3xl text-[clamp(2rem,4vw,3.25rem)] leading-[1.08] font-bold tracking-[-0.03em] text-ink">
            {project.client}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted">
            {project.summary}
          </p>
        </header>

        {/* Capa principal do Case */}
        <div className="overflow-hidden rounded-[28px] border border-border shadow-window">
          <PortfolioVisualFrame
            title={project.client}
            subtitle={`${project.sector} — ${project.packageLabel}`}
            image={project.coverImage}
            palette={project.palette}
            badge={`CASE ${project.index}`}
            aspectClass="aspect-[21/9]"
            sizes="(max-width: 1200px) 100vw, 1180px"
          />
        </div>

        {/* Contexto: Desafio, Solução, Entregáveis e Paleta */}
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="rounded-[24px] border border-border bg-surface p-7">
              <SectionTag>01 / O DESAFIO</SectionTag>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {project.challenge}
              </p>
            </div>
            <div className="rounded-[24px] border border-border bg-surface p-7">
              <SectionTag>02 / A SOLUÇÃO NORMA</SectionTag>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {project.solution}
              </p>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-[24px] border border-border bg-surface p-7">
              <SectionTag>ENTREGÁVEIS DO PROJETO</SectionTag>
              <ul className="mt-4 space-y-2.5">
                {project.deliverables.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm text-ink"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface-alt text-ink">
                      <Check className="h-3 w-3" strokeWidth={2.25} />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-[24px] border border-border bg-surface p-7">
              <SectionTag>PALETA DO SISTEMA</SectionTag>
              <div className="mt-4 grid grid-cols-4 gap-2.5">
                {project.palette.map((hex) => (
                  <div key={hex} className="space-y-1.5">
                    <div
                      className="h-12 w-full rounded-[12px] border border-border"
                      style={{ backgroundColor: hex }}
                    />
                    <p className="font-mono text-[10px] text-muted uppercase">
                      {hex}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Pranchas e Materiais do Projeto */}
        <section className="space-y-6">
          <div>
            <SectionTag>03 / MATERIAIS E PRANCHAS DO PROJETO</SectionTag>
            <h2 className="mt-2 text-2xl font-bold tracking-[-0.02em] text-ink">
              Apresentação visual e entregáveis
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {project.materials.map((mat) => (
              <div
                key={mat.id}
                className={`overflow-hidden rounded-[24px] border border-border bg-surface ${
                  mat.aspect === "wide" ? "md:col-span-2" : ""
                }`}
              >
                <PortfolioVisualFrame
                  title={mat.title}
                  subtitle={mat.description}
                  image={mat.image}
                  palette={project.palette}
                  badge={mat.category}
                  aspectClass={
                    mat.aspect === "wide" ? "aspect-[21/9]" : "aspect-[16/10]"
                  }
                  sizes={
                    mat.aspect === "wide"
                      ? "(max-width: 1200px) 100vw, 1180px"
                      : "(max-width: 768px) 100vw, 590px"
                  }
                />
                <div className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="text-base font-bold text-ink">{mat.title}</h3>
                    <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted">
                      {mat.description}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {mat.specs.map((spec) => (
                      <span
                        key={spec}
                        className="rounded-full bg-surface-alt px-3 py-1 font-mono text-[10px] font-medium text-muted"
                      >
                        {spec}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* CTA para contratar o mesmo pacote */}
        {relatedPackage && (
          <section className="rounded-[32px] bg-ink p-8 text-white sm:p-12">
            <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-xl">
                <SectionTag light>MESMO ESCOPO DESTE PROJETO</SectionTag>
                <h2 className="mt-3 text-2xl font-bold tracking-[-0.02em] sm:text-3xl">
                  {relatedPackage.name} —{" "}
                  <span className="text-lime tabular-nums">
                    {formatBrlFromCents(relatedPackage.basePriceCents)}
                  </span>
                </h2>
                <p className="mt-2 text-sm text-white/70">
                  Prazo fechado de {relatedPackage.businessDaysSla} dias úteis
                  após a reunião de alinhamento.
                </p>
              </div>
              <PrimaryCtaLink href={`/checkout/${relatedPackage.slug}`}>
                Contratar este pacote
              </PrimaryCtaLink>
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
