import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { OrderStatus } from "@/types/database";

export function formatBrlFromCents(cents: number, showDecimals = false): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  });
}

export function formatDatePtBr(isoDate: string | null | undefined): string {
  if (!isoDate) return "—";
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(isoDate);
  const date = isDateOnly ? new Date(`${isoDate}T12:00:00Z`) : new Date(isoDate);
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeZone: "America/Sao_Paulo",
  }).format(date);
}

export function formatDateTimePtBr(isoDateTime: string | null | undefined): string {
  if (!isoDateTime) return "—";
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(isoDateTime));
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { step: string; label: string; shortLabel: string; tone: "lime" | "cyan" | "ink" }
> = {
  awaiting_briefing: {
    step: "01",
    label: "01 / BRIEFING PENDENTE",
    shortLabel: "Briefing Pendente",
    tone: "lime",
  },
  ready_to_schedule: {
    step: "02",
    label: "02 / AGENDAR ALINHAMENTO",
    shortLabel: "Agendar Alinhamento",
    tone: "lime",
  },
  meeting_scheduled: {
    step: "03",
    label: "03 / REUNIÃO CONFIRMADA",
    shortLabel: "Reunião Confirmada",
    tone: "cyan",
  },
  in_production: {
    step: "04",
    label: "04 / EM PRODUÇÃO",
    shortLabel: "Em Produção",
    tone: "cyan",
  },
  awaiting_review: {
    step: "05",
    label: "05 / AGUARDANDO SUA ANÁLISE",
    shortLabel: "Aguardando Análise",
    tone: "lime",
  },
  completed: {
    step: "06",
    label: "06 / CONCLUÍDO",
    shortLabel: "Concluído",
    tone: "ink",
  },
  canceled: {
    step: "—",
    label: "CANCELADO",
    shortLabel: "Cancelado",
    tone: "ink",
  },
};

export function SectionTag({
  children,
  className = "",
  light = false,
}: {
  children: React.ReactNode;
  className?: string;
  light?: boolean;
}) {
  return (
    <p
      className={`inline-flex items-center gap-2 font-mono text-[11px] font-medium tracking-[0.12em] uppercase ${
        light ? "text-white/65" : "text-muted"
      } ${className}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          light ? "bg-lime" : "bg-cyan"
        }`}
      />
      {children}
    </p>
  );
}

export function StatusBadge({
  status,
  suffix,
}: {
  status: OrderStatus;
  suffix?: string;
}) {
  const meta = ORDER_STATUS_META[status];
  const styles =
    meta.tone === "lime"
      ? "bg-lime text-ink border border-ink/10"
      : meta.tone === "cyan"
        ? "bg-[#e3fafc] text-ink border border-cyan/30"
        : "bg-ink text-white border border-ink";

  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 font-mono text-[11px] font-semibold tracking-[0.06em] uppercase tabular-nums ${styles}`}
    >
      {meta.label}
      {suffix ? ` — ${suffix}` : ""}
    </span>
  );
}

export function FastTrackBadge() {
  return (
    <span className="inline-flex items-center rounded-full bg-lime px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-[0.08em] text-ink uppercase">
      FAST-TRACK
    </span>
  );
}

/**
 * Glossy tactile pill CTA inspired by clean SaaS primary actions
 */
export function PrimaryCtaLink({
  href,
  children,
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`group relative inline-flex h-12 items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-full border border-white/70 bg-cta px-6 text-sm font-semibold text-ink shadow-floating transition-all duration-200 hover:scale-[1.02] hover:bg-accent-hover ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-3 top-0.5 h-1/2 rounded-full bg-gradient-to-b from-white/70 to-transparent"
      />
      <span className="relative">{children}</span>
      <ArrowUpRight
        className="relative h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        strokeWidth={1.75}
      />
    </Link>
  );
}
