import type { PackageSlug } from "@/types/database";

export interface PackageDefinition {
  slug: PackageSlug;
  code: string;
  name: string;
  highlight?: string;
  basePriceCents: number;
  businessDaysSla: number;
  fastTrackBusinessDaysSla: number;
  revisionsIncluded: number;
  hasTwoPhases: boolean;
  conceptualProposal: string;
  deliverables: string[];
}

export interface CheckoutAddonDefinition {
  slug:
    | "fast-track"
    | "kit-papelaria"
    | "kit-aplicacoes-digitais"
    | "pitch-deck"
    | "kit-embalagem-base";
  name: string;
  description: string;
  pricingType: "percentage_of_base" | "fixed";
  /** Percentage (e.g. 25) when pricingType === 'percentage_of_base', or cents when 'fixed' */
  amount: number;
  extraBusinessDays: number;
  availableFor: PackageSlug[];
}

export const PACKAGES: readonly PackageDefinition[] = [
  {
    slug: "identidade-base",
    code: "01",
    name: "Identidade Visual Base",
    basePriceCents: 120_000,
    businessDaysSla: 6,
    fastTrackBusinessDaysSla: 4,
    revisionsIncluded: 2,
    hasTwoPhases: false,
    conceptualProposal: "Direção visual enxuta para lançar com consistência",
    deliverables: [
      "Logotipo principal + versão reduzida (ícone / avatar)",
      "Paleta cromática essencial (HEX, RGB e CMYK)",
      "Sistema tipográfico recomendado (fonte principal + apoio)",
      "2 mockups realistas de apresentação",
      "Mini guia de uso da marca em PDF (4–6 págs) + vetores (.ai, .svg, .eps, .png)",
    ],
  },
  {
    slug: "identidade-visual",
    code: "02",
    name: "Identidade Visual Essencial",
    highlight: "Mais escolhido",
    basePriceCents: 200_000,
    businessDaysSla: 10,
    fastTrackBusinessDaysSla: 6,
    revisionsIncluded: 2,
    hasTwoPhases: false,
    conceptualProposal: "Sistema visual completo e fundamentado para escalar",
    deliverables: [
      "Logotipo principal + variações responsivas (horizontal, compacta e ícone/avatar)",
      "Paleta cromática completa (HEX, RGB, CMYK)",
      "Sistema tipográfico institucional com hierarquia de uso",
      "Elemento gráfico de apoio (grafismo / padrão visual)",
      "4 mockups realistas de aplicação",
      "Guia da marca em PDF (10–12 págs) + vetores abertos (.ai, .svg, .eps, .png)",
    ],
  },
  {
    slug: "branding-completo",
    code: "03",
    name: "Branding & Identidade Completa",
    basePriceCents: 390_000,
    businessDaysSla: 18,
    fastTrackBusinessDaysSla: 12,
    revisionsIncluded: 2,
    hasTwoPhases: true,
    conceptualProposal: "Estratégia + Identidade Verbal + Universo Visual Completo",
    deliverables: [
      "Estratégia: diagnóstico competitivo, público, proposta de valor e arquétipo",
      "Identidade Verbal: tom de voz, pilares de mensagem, vocabulário e manifesto",
      "Sistema Visual completo: logo, variações responsivas, paleta (HEX, RGB, CMYK, Pantone), tipografia, grafismos e direção fotográfica",
      "Papelaria corporativa completa + guia de aplicações digitais e impressas",
      "8 mockups realistas + Manual Completo PDF + arquivos matrizes",
    ],
  },
] as const;

export const CHECKOUT_ADDONS: readonly CheckoutAddonDefinition[] = [
  {
    slug: "fast-track",
    name: "Entrega Prioritária (Fast-Track)",
    description:
      "Reduz o prazo padrão de entrega (limitado a 1 vaga prioritária por semana).",
    pricingType: "percentage_of_base",
    amount: 25,
    extraBusinessDays: 0,
    availableFor: ["identidade-base", "identidade-visual", "branding-completo"],
  },
  {
    slug: "kit-papelaria",
    name: "Kit Papelaria Corporativa Essencial",
    description:
      "Arquivos fechados para impressão e uso digital de cartão de visita, assinatura de e-mail e papel timbrado.",
    pricingType: "fixed",
    amount: 35_000,
    extraBusinessDays: 2,
    availableFor: ["identidade-base", "identidade-visual"],
  },
  {
    slug: "kit-aplicacoes-digitais",
    name: "Kit de Aplicações Digitais da Marca",
    description:
      "Avatares otimizados, capas institucionais (LinkedIn/YouTube), favicon e 4 fundos de marca prontos para uso.",
    pricingType: "fixed",
    amount: 45_000,
    extraBusinessDays: 2,
    availableFor: ["identidade-base", "identidade-visual"],
  },
  {
    slug: "pitch-deck",
    name: "Apresentação Comercial / Pitch Deck Base",
    description:
      "Template institucional com 12 slides mestres editáveis (Figma, Google Slides ou PowerPoint).",
    pricingType: "fixed",
    amount: 75_000,
    extraBusinessDays: 2,
    availableFor: ["identidade-base", "identidade-visual", "branding-completo"],
  },
  {
    slug: "kit-embalagem-base",
    name: "Aplicação em Embalagem ou Rótulo (1 SKU)",
    description:
      "Desdobramento da nova identidade visual sobre faca técnica (dieline) fornecida pelo cliente.",
    pricingType: "fixed",
    amount: 65_000,
    extraBusinessDays: 2,
    availableFor: ["identidade-visual", "branding-completo"],
  },
] as const;

export const EXTRA_REVISION_RATE = 0.15;
export const EXTRA_REVISION_BUSINESS_DAYS = 2;

export function getPackageBySlug(slug: string): PackageDefinition | undefined {
  return PACKAGES.find((pkg) => pkg.slug === slug);
}

export function calculateAddonPriceCents(
  pkg: PackageDefinition,
  addon: CheckoutAddonDefinition,
): number {
  if (addon.pricingType === "percentage_of_base") {
    return Math.round((pkg.basePriceCents * addon.amount) / 100);
  }
  return addon.amount;
}

export function calculateOrderTotals(
  pkg: PackageDefinition,
  selectedAddonSlugs: string[],
) {
  const validAddons = CHECKOUT_ADDONS.filter(
    (addon) =>
      selectedAddonSlugs.includes(addon.slug) &&
      addon.availableFor.includes(pkg.slug),
  );

  const hasFastTrack = validAddons.some((addon) => addon.slug === "fast-track");

  const addonsTotalCents = validAddons.reduce(
    (sum, addon) => sum + calculateAddonPriceCents(pkg, addon),
    0,
  );

  const extraVisualDays = hasFastTrack
    ? 0
    : validAddons.reduce((sum, addon) => sum + addon.extraBusinessDays, 0);

  const businessDaysSla = hasFastTrack
    ? pkg.fastTrackBusinessDaysSla
    : pkg.businessDaysSla + extraVisualDays;

  return {
    basePriceCents: pkg.basePriceCents,
    totalPriceCents: pkg.basePriceCents + addonsTotalCents,
    businessDaysSla,
    isFastTrack: hasFastTrack,
    selectedAddons: validAddons.map((addon) => ({
      slug: addon.slug,
      name: addon.name,
      price_cents: calculateAddonPriceCents(pkg, addon),
      extra_business_days: hasFastTrack ? 0 : addon.extraBusinessDays,
    })),
  };
}
