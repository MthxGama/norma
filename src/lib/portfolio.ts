import type { PackageSlug } from "@/types/database";

export interface PortfolioMaterial {
  id: string;
  title: string;
  category:
    | "Logotipo & Grid"
    | "Paleta & Tipografia"
    | "Aplicações & Mockups"
    | "Manual da Marca"
    | "Papelaria & Pitch Deck";
  description: string;
  /** Caminho relativo a /public (ex.: "/portfolio/kora/01-logo.webp"). Quando vazio, exibe preview visual estruturado. */
  image?: string;
  specs: string[];
  aspect?: "wide" | "square";
}

export interface PortfolioCase {
  slug: string;
  index: string;
  client: string;
  sector: string;
  location: string;
  year: string;
  packageSlug: PackageSlug;
  packageLabel: string;
  deliveryDays: number;
  summary: string;
  challenge: string;
  solution: string;
  deliverables: string[];
  palette: string[];
  /** Caminho relativo a /public (ex.: "/portfolio/kora/capa.webp"). */
  coverImage?: string;
  materials: PortfolioMaterial[];
}

/**
 * Fonte única de verdade do Portfólio e Materiais da Norma.
 * Para publicar suas imagens reais, salve os arquivos em `public/portfolio/<slug>/`
 * e preencha `coverImage` e `image` em cada material abaixo.
 */
export const PORTFOLIO_CASES: readonly PortfolioCase[] = [
  {
    slug: "kora-arquitetura",
    index: "01",
    client: "Kora Arquitetura Corporativa",
    sector: "Arquitetura & Engenharia Turnkey",
    location: "São Paulo • Curitiba",
    year: "2026",
    packageSlug: "branding-completo",
    packageLabel: "Branding & Identidade Completa",
    deliveryDays: 18,
    summary:
      "Reposicionamento completo, arquitetura de submarcas (Kora Obra e Kora Objetos) e sistema visual de precisão técnica.",
    challenge:
      "A Kora entregava escritórios corporativos de alto padrão para fintechs, mas sua antiga marca transmitia estética residencial e dificultava justificar projetos técnicos frente a construtoras tradicionais.",
    solution:
      "Estruturamos o posicionamento em torno de método e cronograma fechado, criando uma identidade tipográfica rigorosa, paleta mineral de alto contraste, manual completo e kit de propostas para CFOs.",
    deliverables: [
      "Estratégia & Arquitetura de Marca",
      "Identidade Verbal & Manifesto",
      "Logotipo + Sistema Tipográfico",
      "Papelaria & Pitch Deck (12 slides)",
      "Manual Completo da Marca (PDF)",
    ],
    palette: ["#040F24", "#1E293B", "#1FBCCF", "#E2E8F0"],
    coverImage: "/portfolio/kora-arquitetura/eleva 1.png",
    materials: [
      {
        id: "kora-logo",
        title: "Construção do Logotipo e Grid Modular",
        category: "Logotipo & Grid",
        description:
          "Versão principal horizontal, variação compacta, área de proteção e aplicação em fundos claros e escuros.",
        image: "/portfolio/kora-arquitetura/eleva 2.png",
        specs: [".AI", ".SVG", ".EPS", "Grid 8px"],
        aspect: "wide",
      },
      {
        id: "kora-palette",
        title: "Paleta Mineral e Hierarquia Tipográfica",
        category: "Paleta & Tipografia",
        description:
          "Combinação de sans geométrica para títulos institucionais com monoespaçada para pranchas técnicas e métricas de obra.",
        image: "/portfolio/kora-arquitetura/eleva 3.png",
        specs: ["HEX", "RGB", "CMYK", "Pantone"],
        aspect: "square",
      },
      {
        id: "kora-stationery",
        title: "Papelaria Executiva e Proposta Comercial",
        category: "Papelaria & Pitch Deck",
        description:
          "Cartão de visita em papel algodão, pasta de projeto, assinatura de e-mail e 12 slides mestres para apresentação a diretorias.",
        image: "/portfolio/kora-arquitetura/eleva 4.png",
        specs: ["PDF/X-1a", "Figma", "Google Slides"],
        aspect: "square",
      },
      {
        id: "kora-mockups",
        title: "Sinalização de Obra e Aplicações Físicas",
        category: "Aplicações & Mockups",
        description:
          "Desdobramento da identidade em tapumes corporativos, crachás técnicos, placas de sinalização e capa de caderno de especificações.",
        image: "/portfolio/kora-arquitetura/eleva 5.png",
        specs: ["8 Mockups", "Vetores Fechados"],
        aspect: "wide",
      },
    ],
  },
  {
    slug: "vertice-cafe",
    index: "02",
    client: "Vértice Torrefação Especial",
    sector: "Alimentos & Café Especial",
    location: "Belo Horizonte",
    year: "2026",
    packageSlug: "identidade-visual",
    packageLabel: "Identidade Visual Essencial",
    deliveryDays: 10,
    summary:
      "Sistema visual autoral com grafismo geométrico modular, variações responsivas e desdobramento pronto para embalagens.",
    challenge:
      "A torrefação precisava sair de um logotipo improvisado para competir nas prateleiras de empórios selecionados e assinaturas recorrentes sem perder a clareza de origem e torra.",
    solution:
      "Desenvolvemos um símbolo geométrico inspirado em curvas de nível da serra mineira, paleta terrosa contrastada por selo de alta visibilidade e um sistema flexível para diferentes microlotes.",
    deliverables: [
      "Logotipo + Variações Responsivas",
      "Paleta Cromática (HEX, RGB, CMYK)",
      "Grafismo de Apoio Proprietário",
      "4 Mockups Realistas",
      "Guia da Marca em PDF (12 págs)",
    ],
    palette: ["#1C1917", "#78350F", "#ADEE68", "#F5F5F4"],
    materials: [
      {
        id: "vertice-logo",
        title: "Símbolo, Logotipo e Assinatura Compacta",
        category: "Logotipo & Grid",
        description:
          "Estudo de redução para selos de 15mm, avatar digital e versão principal para rótulos frontais.",
        specs: [".AI", ".SVG", ".PNG 300dpi"],
        aspect: "wide",
      },
      {
        id: "vertice-pattern",
        title: "Grafismo Proprietário e Sistema Cromático",
        category: "Paleta & Tipografia",
        description:
          "Padrão contínuo aplicável em sacolas, papel seda, caixas de envio e banners digitais.",
        specs: ["Pattern Vetorial", "CMYK / RGB"],
        aspect: "square",
      },
      {
        id: "vertice-packaging",
        title: "Mockups de Embalagem e Copo Take-Away",
        category: "Aplicações & Mockups",
        description:
          "Visualização realista da marca aplicada em embalagem pouch 250g, etiqueta de microlote e copo térmico.",
        specs: ["4 Mockups", "Alta Resolução"],
        aspect: "square",
      },
      {
        id: "vertice-guide",
        title: "Guia Prático da Marca (12 páginas)",
        category: "Manual da Marca",
        description:
          "Regras objetivas de aplicação, usos incorretos, códigos de cor e fontes para autonomia total da equipe.",
        specs: ["PDF Interativo", "12 páginas"],
        aspect: "wide",
      },
    ],
  },
  {
    slug: "norte-clinica",
    index: "03",
    client: "Norte Medicina Integrada",
    sector: "Saúde & Longevidade",
    location: "Florianópolis",
    year: "2026",
    packageSlug: "identidade-base",
    packageLabel: "Identidade Visual Base",
    deliveryDays: 6,
    summary:
      "Identidade visual enxuta, serena e confiável criada em 6 dias úteis para o lançamento da primeira unidade da clínica.",
    challenge:
      "A clínica tinha data marcada para inauguração e precisava de uma presença visual profissional, limpa e acolhedora — fugindo dos clichês verdes/azuis hospitalares — em prazo curto.",
    solution:
      "Entregamos um logotipo tipográfico com detalhe geométrico sutil, paleta calma de alto contraste e mini guia de uso imediato para receituários, fachada e canais digitais.",
    deliverables: [
      "Logotipo Principal + Ícone/Avatar",
      "Paleta Cromática Essencial",
      "Tipografia Principal + Apoio",
      "2 Mockups Realistas",
      "Mini Guia da Marca em PDF",
    ],
    palette: ["#04241F", "#1FBCCF", "#E2E8F0", "#FFFFFF"],
    materials: [
      {
        id: "norte-logo",
        title: "Logotipo Principal e Monograma Reduzido",
        category: "Logotipo & Grid",
        description:
          "Assinatura principal para fachada e cabeçalhos, acompanhada de ícone circular para perfis digitais e carimbos.",
        specs: [".AI", ".SVG", ".EPS", ".PNG"],
        aspect: "wide",
      },
      {
        id: "norte-guide",
        title: "Mini Guia de Uso e Sistema Cromático",
        category: "Manual da Marca",
        description:
          "Documento enxuto de 6 páginas com especificações de cor, fontes gratuitas licenciadas e proporções mínimas.",
        specs: ["PDF", "6 páginas", "Google Fonts"],
        aspect: "square",
      },
      {
        id: "norte-mockups",
        title: "Aplicações de Lançamento",
        category: "Aplicações & Mockups",
        description:
          "Simulação realista em placa de recepção, receituário impresso e pasta de exames.",
        specs: ["2 Mockups", "Print & Digital"],
        aspect: "square",
      },
    ],
  },
] as const;

export function getPortfolioCaseBySlug(slug: string): PortfolioCase | undefined {
  return PORTFOLIO_CASES.find((item) => item.slug === slug);
}

export function getAllPortfolioMaterials() {
  return PORTFOLIO_CASES.flatMap((project) =>
    project.materials.map((material) => ({
      ...material,
      projectSlug: project.slug,
      projectClient: project.client,
      packageSlug: project.packageSlug,
      packageLabel: project.packageLabel,
      palette: project.palette,
    })),
  );
}
