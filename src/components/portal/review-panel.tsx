"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Download, PlayCircle, RotateCcw, CreditCard } from "lucide-react";
import { EXTRA_REVISION_RATE } from "@/lib/catalog";
import type { OrderPhase, PackageSlug, PresentationRow, RevisionRow } from "@/types/database";
import { formatBrlFromCents, formatDateTimePtBr, SectionTag } from "@/components/ui";

interface ReviewPanelProps {
  orderId: string;
  packageSlug: PackageSlug;
  currentPhase: OrderPhase | null;
  basePriceCents: number;
  revisionsIncluded: number;
  revisionsUsed: number;
  presentations: PresentationRow[];
  revisions: RevisionRow[];
}

export function ReviewPanel({
  orderId,
  packageSlug,
  currentPhase,
  basePriceCents,
  revisionsIncluded,
  revisionsUsed,
  presentations,
  revisions,
}: ReviewPanelProps) {
  const router = useRouter();
  const latestPresentation = presentations[0];
  const limitReached = revisionsUsed >= revisionsIncluded;
  const extraRevisionCents = Math.round(basePriceCents * EXTRA_REVISION_RATE);

  const [showRevisionForm, setShowRevisionForm] = useState(false);
  const [feedbackText, setFeedbackText] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const isStrategyPhase =
    packageSlug === "branding-completo" && currentPhase === "strategy";

  async function handleDownloadPresentation(storagePath: string) {
    setErrorMsg(null);
    const res = await fetch(
      `/api/orders/${orderId}/deliverables?bucket=stage-presentations&path=${encodeURIComponent(storagePath)}`,
    );
    const data = (await res.json()) as { signedUrl?: string; error?: string };
    if (!res.ok || !data.signedUrl) {
      setErrorMsg(data.error ?? "Erro ao gerar link do PDF.");
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  async function handleApprove() {
    const confirmText = isStrategyPhase
      ? "Confirmar aprovação da etapa de Estratégia? O pedido avançará para a etapa de Sistema Visual com 2 novas rodadas de revisão."
      : "Confirmar aprovação final do projeto? Os arquivos finais serão liberados após a conclusão.";

    if (!window.confirm(confirmText)) return;

    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/orders/${orderId}/approve`, {
        method: "POST",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Erro ao aprovar etapa.");
        return;
      }
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmitRevision(e: React.FormEvent) {
    e.preventDefault();
    if (!latestPresentation) return;
    setBusy(true);
    setErrorMsg(null);

    try {
      const res = await fetch(`/api/orders/${orderId}/revisions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          presentationId: latestPresentation.id,
          feedbackText,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Erro ao enviar solicitação de ajustes.");
        return;
      }
      setFeedbackText("");
      setShowRevisionForm(false);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleBuyExtraRevision() {
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const res = await fetch("/api/orders/extra-addon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId,
          addonType: "extra-revision",
          paymentMethod: "PIX",
        }),
      });
      const data = (await res.json()) as {
        checkoutUrl?: string;
        simulated?: boolean;
        error?: string;
      };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Erro ao iniciar checkout de rodada extra.");
        return;
      }
      if (data.simulated) {
        setInfoMsg(
          "Checkout de Rodada Extra simulado. Configure ASAAS_API_KEY para pagamento real.",
        );
        return;
      }
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {latestPresentation ? (
        <div className="rounded-[24px] border border-border bg-surface p-7 text-ink sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SectionTag>
              APRESENTAÇÃO RODADA {latestPresentation.round_number} •{" "}
              {latestPresentation.stage === "strategy"
                ? "ESTRATÉGIA & IDENTIDADE VERBAL"
                : "SISTEMA VISUAL"}
            </SectionTag>
            <span className="text-xs font-medium text-navy/60 tabular-nums">
              Publicada em {formatDateTimePtBr(latestPresentation.created_at)}
            </span>
          </div>

          {latestPresentation.notes && (
            <p className="mt-4 rounded-[16px] bg-surface-muted p-4 text-sm leading-relaxed text-navy/80">
              {latestPresentation.notes}
            </p>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() =>
                handleDownloadPresentation(latestPresentation.pdf_storage_path)
              }
              className="inline-flex items-center gap-2 rounded-full bg-navy px-5 py-3 text-xs font-semibold text-white transition-all hover:scale-[1.02]"
            >
              <Download className="h-4 w-4 text-lime" strokeWidth={1.75} />
              Baixar Apresentação (PDF)
            </button>

            {latestPresentation.video_url && (
              <a
                href={latestPresentation.video_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-denim px-5 py-3 text-xs font-semibold text-white transition-all hover:scale-[1.02]"
              >
                <PlayCircle className="h-4 w-4 text-lime" strokeWidth={1.75} />
                Assistir Vídeo Explicativo
              </a>
            )}
          </div>

          <div className="mt-8 border-t border-navy/10 pt-6">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={handleApprove}
                className="inline-flex items-center gap-2 rounded-full bg-lime px-6 py-3.5 text-sm font-semibold text-navy transition-all hover:scale-[1.02] hover:bg-accent-hover disabled:opacity-50"
              >
                <Check className="h-4 w-4" strokeWidth={2} />
                {isStrategyPhase
                  ? "Aprovar Estratégia e avançar para Sistema Visual"
                  : "Aprovar projeto e seguir para entrega final"}
              </button>

              {!limitReached && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setShowRevisionForm((prev) => !prev)}
                  className="inline-flex items-center gap-2 rounded-full border border-navy/20 bg-surface-muted px-5 py-3.5 text-xs font-semibold text-navy hover:border-navy"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Solicitar ajustes ({revisionsUsed}/{revisionsIncluded} usadas)
                </button>
              )}
            </div>

            {showRevisionForm && !limitReached && (
              <form onSubmit={handleSubmitRevision} className="mt-6 space-y-4">
                <label className="block text-xs font-semibold text-navy/75">
                  Consolidado de ajustes (Rodada {revisionsUsed + 1} de{" "}
                  {revisionsIncluded})
                </label>
                <textarea
                  required
                  rows={5}
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="Concentre todas as observações desta rodada em um único envio estruturado..."
                  className="w-full rounded-[16px] border border-navy/15 bg-surface-muted p-4 text-sm text-navy outline-none focus:border-denim focus:bg-white"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-full bg-navy px-6 py-3 text-xs font-semibold text-white transition-all hover:scale-[1.02] disabled:opacity-50"
                >
                  {busy ? "Enviando..." : "Enviar rodada consolidada de revisão"}
                </button>
              </form>
            )}

            {limitReached && (
              <div className="mt-6 rounded-[20px] bg-navy p-6 text-white">
                <span className="inline-flex rounded-full bg-lime px-3 py-1 text-[11px] font-semibold text-navy uppercase tabular-nums">
                  LIMITE DE REVISÕES ATINGIDO ({revisionsUsed}/{revisionsIncluded})
                </span>
                <p className="mt-3 text-sm text-white/80">
                  Você já utilizou as rodadas inclusas desta etapa. Para solicitar
                  novos ajustes mantendo a previsibilidade da agenda, contrate uma{" "}
                  <strong className="text-white">Rodada Extra de Revisão</strong>{" "}
                  (15% do pacote base e +2 dias úteis ao prazo).
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleBuyExtraRevision}
                  className="mt-4 inline-flex items-center gap-2 rounded-full bg-lime px-5 py-3 text-xs font-semibold text-navy transition-all hover:scale-[1.02] disabled:opacity-50"
                >
                  <CreditCard className="h-4 w-4" strokeWidth={1.75} />
                  Contratar Rodada Extra ({formatBrlFromCents(extraRevisionCents)})
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-[28px] bg-white p-7 text-sm text-navy/70">
          A apresentação está sendo sincronizada pelo estúdio.
        </div>
      )}

      {errorMsg && (
        <div className="rounded-[16px] bg-white p-4 text-xs font-semibold text-navy">
          {errorMsg}
        </div>
      )}
      {infoMsg && (
        <div className="rounded-[16px] bg-lime p-4 text-xs font-semibold text-navy">
          {infoMsg}
        </div>
      )}

      {revisions.length > 0 && (
        <div className="rounded-[24px] border border-border bg-surface p-7 text-ink">
          <SectionTag>HISTÓRICO DE REVISÕES DESTE PEDIDO</SectionTag>
          <div className="mt-4 space-y-3">
            {revisions.map((rev) => (
              <div
                key={rev.id}
                className="rounded-[16px] bg-surface-muted p-4"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-denim tabular-nums">
                  <span>
                    RODADA {rev.round_number}
                    {rev.is_paid_extra ? " (RODADA EXTRA)" : ""}
                  </span>
                  <span className="text-navy/60">
                    {formatDateTimePtBr(rev.created_at)}
                  </span>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm text-navy">
                  {rev.feedback_text}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
