import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { PORTFOLIO_CASES } from "@/lib/portfolio";
import { PortfolioVisualFrame } from "@/components/marketing/portfolio-card-visual";
import { PortfolioGallery } from "@/components/marketing/portfolio-gallery";
import { PrimaryCtaLink, SectionTag } from "@/components/ui";

export const metadata: Metadata = {
  title: "Portfólio e Materiais",
  description:
    "Conheça os projetos, pranchas de identidade visual, manuais da marca e entregáveis reais produzidos pela Norma.",
};

export default function PortfolioPage() {
  return (
    <div className="bg-bg pt-28 pb-24">
      <div className="mx-auto max-w-[1180px] space-y-20 px-4 xl:px-0">
        {/* Cabeçalho */}
        <section>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-xs font-medium text-muted transition-colors hover:border-ink/40 hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            Voltar ao início
          </Link>

          <div className="mt-6 grid gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <SectionTag>PORTFÓLIO & ACERVO DE MATERIAIS</SectionTag>
              <h1 className="mt-3 text-[clamp(2rem,4vw,3.25rem)] leading-[1.08] font-bold tracking-[-0.03em] text-ink">
                Sistemas de marca projetados para funcionar no mundo real.
              </h1>
            </div>
            <p className="text-base leading-relaxed text-muted lg:col-span-5">
              Explore os 3 projetos em destaque e navegue pelos materiais
              entregues — do grid de logotipo aos manuais em PDF, papelaria e
              aplicações físicas.
            </p>
          </div>
        </section>

        {/* Os 3 Cases Principais */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <SectionTag>01 / PROJETOS EM DESTAQUE</SectionTag>
              <h2 className="mt-2 text-2xl font-bold tracking-[-0.02em] text-ink">
                Três níveis de escopo aplicados na prática
              </h2>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {PORTFOLIO_CASES.map((project) => (
              <Link
                key={project.slug}
                href={`/portfolio/${project.slug}`}
                className="group flex flex-col justify-between overflow-hidden rounded-[24px] border border-border bg-surface transition-all duration-200 hover:border-ink/40 hover:shadow-floating"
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
                      <span>CASE {project.index}</span>
                      <span>{project.deliveryDays} dias úteis</span>
                    </div>
                    <h3 className="mt-2.5 text-xl font-bold tracking-[-0.02em] text-ink">
                      {project.client}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted">
                      {project.summary}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-border px-6 py-4 text-xs font-semibold text-ink">
                  <span>Ver pranchas e materiais ({project.materials.length})</span>
                  <ArrowUpRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    strokeWidth={1.75}
                  />
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Galeria Filtrável de Todos os Materiais */}
        <section id="materiais" className="space-y-6">
          <div>
            <SectionTag>02 / ACERVO DE MATERIAIS E ENTREGÁVEIS</SectionTag>
            <h2 className="mt-2 text-2xl font-bold tracking-[-0.02em] text-ink">
              Filtre por pacote ou tipo de material
            </h2>
            <p className="mt-1.5 text-sm text-muted">
              Veja exatamente o padrão de acabamento entregue dentro de cada
              pacote de identidade visual da Norma.
            </p>
          </div>

          <PortfolioGallery />
        </section>

        {/* CTA Final */}
        <section className="rounded-[32px] bg-ink p-8 text-white sm:p-12">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <SectionTag light>SUA MARCA AQUI</SectionTag>
              <h2 className="mt-3 text-2xl font-bold tracking-[-0.02em] sm:text-3xl">
                Pronto para construir o sistema visual da sua empresa?
              </h2>
              <p className="mt-2 text-sm text-white/70">
                Escolha entre os três pacotes fechados de identidade visual e
                inicie o briefing hoje mesmo.
              </p>
            </div>
            <PrimaryCtaLink href="/#pacotes">Ver pacotes e preços</PrimaryCtaLink>
          </div>
        </section>
      </div>
    </div>
  );
}
