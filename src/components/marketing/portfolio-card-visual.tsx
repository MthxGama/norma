import Image from "next/image";

interface PortfolioVisualProps {
  title: string;
  subtitle?: string;
  image?: string;
  palette: readonly string[];
  badge?: string;
  aspectClass?: string;
  sizes?: string;
}

/**
 * Renderiza a imagem real do portfólio/material quando configurada em `src/lib/portfolio.ts`,
 * ou uma prancha visual editorial estruturada com a paleta do projeto enquanto a foto não é adicionada.
 */
export function PortfolioVisualFrame({
  title,
  subtitle,
  image,
  palette,
  badge,
  aspectClass = "aspect-[16/10]",
  sizes = "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw",
}: PortfolioVisualProps) {
  const primary = palette[0] ?? "#040F24";
  const secondary = palette[1] ?? "#1FBCCF";
  const accent = palette[2] ?? "#ADEE68";

  if (image) {
    return (
      <div
        className={`relative w-full overflow-hidden bg-surface-alt ${aspectClass}`}
      >
        <Image
          src={image}
          alt={title}
          fill
          sizes={sizes}
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex w-full flex-col justify-between overflow-hidden p-6 transition-transform duration-300 ${aspectClass}`}
      style={{
        background: `radial-gradient(circle at 85% 20%, ${secondary}33 0%, transparent 55%), linear-gradient(145deg, ${primary} 0%, #091830 100%)`,
      }}
    >
      {/* Grid arquitetônico sutil */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.16) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />

      <div className="relative flex items-center justify-between gap-2">
        {badge ? (
          <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 font-mono text-[10px] font-medium text-white/90 uppercase backdrop-blur-sm">
            {badge}
          </span>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-1.5">
          {palette.slice(0, 4).map((hex) => (
            <span
              key={hex}
              title={hex}
              className="h-3.5 w-3.5 rounded-full border border-white/30"
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>
      </div>

      <div className="relative mt-auto pt-8">
        <div
          className="mb-3 h-1 w-10 rounded-full"
          style={{ backgroundColor: accent }}
        />
        <p className="text-lg leading-snug font-bold tracking-[-0.02em] text-white sm:text-xl">
          {title}
        </p>
        {subtitle && (
          <p className="mt-1 font-mono text-[11px] text-white/65">{subtitle}</p>
        )}
      </div>
    </div>
  );
}
