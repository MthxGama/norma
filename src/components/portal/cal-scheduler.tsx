"use client";

import { Calendar, ExternalLink } from "lucide-react";

interface CalSchedulerProps {
  orderId: string;
  clientEmail: string;
  clientName: string;
  briefingSubmitted: boolean;
}

/**
 * Regra GEMINI.md #2 (Trava de Agenda):
 * O componente de agendamento Cal.com NUNCA pode ser exibido nem acessado
 * enquanto briefings.status !== 'submitted'.
 */
export function CalScheduler({
  orderId,
  clientEmail,
  clientName,
  briefingSubmitted,
}: CalSchedulerProps) {
  if (!briefingSubmitted) {
    return null;
  }

  const calLink = process.env.NEXT_PUBLIC_CAL_EMBED_LINK;
  if (!calLink) {
    return (
      <div className="rounded-[28px] bg-white p-7 text-navy">
        <p className="inline-flex rounded-full bg-lime px-3 py-1 text-[11px] font-semibold text-navy uppercase">
          CONFIGURAÇÃO CAL.COM PENDENTE
        </p>
        <p className="mt-3 text-sm text-navy/75">
          Defina <code className="font-mono text-denim">NEXT_PUBLIC_CAL_EMBED_LINK</code>{" "}
          no <code className="font-mono text-denim">.env.local</code> para renderizar a
          agenda incorporada de alinhamento.
        </p>
      </div>
    );
  }

  const params = new URLSearchParams({
    embed: "true",
    name: clientName,
    email: clientEmail,
    "metadata[orderId]": orderId,
  });

  const embedUrl = `https://cal.com/${calLink.replace(/^\//, "")}?${params.toString()}`;

  return (
    <div className="overflow-hidden rounded-[28px] bg-white text-navy">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 bg-surface-muted px-6 py-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase">
          <Calendar className="h-4 w-4 text-denim" strokeWidth={1.75} />
          <span>Agenda de Alinhamento (45 a 60 minutos)</span>
        </div>
        <a
          href={embedUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-xs font-semibold text-denim underline underline-offset-4 hover:text-navy"
        >
          Abrir em nova aba <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
        </a>
      </div>
      <iframe
        title="Agendamento de Reunião de Alinhamento — Norma"
        src={embedUrl}
        className="h-[680px] w-full bg-white"
      />
    </div>
  );
}
