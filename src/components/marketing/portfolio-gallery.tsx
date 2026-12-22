"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import {
  getAllPortfolioMaterials,
  type PortfolioMaterial,
} from "@/lib/portfolio";
import { PortfolioVisualFrame } from "@/components/marketing/portfolio-card-visual";
import type { PackageSlug } from "@/types/database";

const PACKAGE_FILTERS: Array<{ value: "all" | PackageSlug; label: string }> = [
  { value: "all", label: "Todos os pacotes" },
  { value: "identidade-base", label: "Identidade Base" },
  { value: "identidade-visual", label: "Identidade Essencial" },
  { value: "branding-completo", label: "Branding Completo" },
];

const CATEGORY_FILTERS: Array<{
  value: "all" | PortfolioMaterial["category"];
  label: string;
}> = [
  { value: "all", label: "Todos os materiais" },
  { value: "Logotipo & Grid", label: "Logotipo & Grid" },
  { value: "Paleta & Tipografia", label: "Paleta & Tipografia" },
  { value: "Aplicações & Mockups", label: "Aplicações & Mockups" },
  { value: "Papelaria & Pitch Deck", label: "Papelaria & Pitch Deck" },
  { value: "Manual da Marca", label: "Manual da Marca" },
];

export function PortfolioGallery() {
  const [pkgFilter, setPkgFilter] = useState<"all" | PackageSlug>("all");
  const [catFilter, setCatFilter] = useState<
    "all" | PortfolioMaterial["category"]
  >("all");

  const allMaterials = useMemo(() => getAllPortfolioMaterials(), []);

  const filtered = useMemo(
    () =>
      allMaterials.filter((item) => {
        const matchPkg = pkgFilter === "all" || item.packageSlug === pkgFilter;
        const matchCat = catFilter === "all" || item.category === catFilter;
        return matchPkg && matchCat;
      }),
    [allMaterials, pkgFilter, catFilter],
  );

  return (
    <div className="space-y-8">
      {/* Filtros */}
      <div className="flex flex-col gap-3 rounded-[20px] border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {PACKAGE_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setPkgFilter(f.value)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                pkgFilter === f.value
                  ? "bg-ink text-white"
                  : "bg-surface-alt text-muted hover:text-ink"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORY_FILTERS.map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => setCatFilter(c.value)}
              className={`rounded-full border px-3 py-1 text-[11px] font-medium transition-colors ${
                catFilter === c.value
                  ? "border-ink bg-lime text-ink"
                  : "border-border bg-bg text-muted hover:border-ink/40 hover:text-ink"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grade de Materiais */}
      {filtered.length === 0 ? (
        <div className="rounded-[24px] border border-border bg-surface p-12 text-center text-sm text-muted">
          Nenhum material encontrado com essa combinação de filtros.
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="group flex flex-col justify-between overflow-hidden rounded-[24px] border border-border bg-surface transition-all duration-200 hover:border-ink/35"
            >
              <div>
                <PortfolioVisualFrame
                  title={item.title}
                  subtitle={item.projectClient}
                  image={item.image}
                  palette={item.palette}
                  badge={item.category}
                  aspectClass="aspect-[16/10]"
                />
                <div className="p-6">
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-muted uppercase">
                    <span>{item.projectClient}</span>
                    <span>{item.packageLabel}</span>
                  </div>
                  <h3 className="mt-2 text-base font-bold text-ink">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted">
                    {item.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-border px-6 py-4">
                <div className="flex flex-wrap gap-1.5">
                  {item.specs.slice(0, 3).map((spec) => (
                    <span
                      key={spec}
                      className="rounded-full bg-surface-alt px-2.5 py-0.5 font-mono text-[10px] font-medium text-muted"
                    >
                      {spec}
                    </span>
                  ))}
                </div>
                <Link
                  href={`/portfolio/${item.projectSlug}`}
                  className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-ink hover:underline"
                >
                  Ver case
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
