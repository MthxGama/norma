"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, FileUp, PackageCheck } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { OrderPhase, OrderStatus } from "@/types/database";
import { SectionTag } from "@/components/ui";

interface AdminOrderActionsProps {
  orderId: string;
  status: OrderStatus;
  currentPhase: OrderPhase | null;
  businessDaysSla: number;
  nextRoundNumber: number;
  hasFinalDeliverable: boolean;
}

export function AdminOrderActions({
  orderId,
  status,
  currentPhase,
  businessDaysSla,
  nextRoundNumber,
  hasFinalDeliverable,
}: AdminOrderActionsProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState("");
  const [notes, setNotes] = useState("");

  const [zipFile, setZipFile] = useState<File | null>(null);
  const [brandbookFile, setBrandbookFile] = useState<File | null>(null);

  async function handleCompleteMeeting() {
    if (
      !window.confirm(
        `Confirmar conclusão da reunião? O prazo de ${businessDaysSla} dias úteis começará no próximo dia útil e o E-mail 05 será enviado ao cliente.`,
      )
    ) {
      return;
    }

    setBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`/api/orders/${orderId}/complete-meeting`, {
        method: "POST",
      });
      const data = (await res.json()) as { error?: string; dueDate?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Erro ao concluir reunião.");
        return;
      }
      setSuccessMsg(`Produção iniciada! Previsão oficial: ${data.dueDate}.`);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handlePublishPresentation(e: React.FormEvent) {
    e.preventDefault();
    if (!pdfFile) {
      setErrorMsg("Selecione o arquivo PDF da apresentação.");
      return;
    }

    setBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const supabase = createSupabaseBrowserClient();
      const stagePrefix = currentPhase ?? "visual";
      const storagePath = `${orderId}/${stagePrefix}-v${nextRoundNumber}.pdf`;

      const { error: uploadErr } = await supabase.storage
        .from("stage-presentations")
        .upload(storagePath, pdfFile, {
          upsert: true,
          contentType: "application/pdf",
        });

      if (uploadErr) {
        throw new Error(`Erro no upload do PDF: ${uploadErr.message}`);
      }

      const res = await fetch(`/api/orders/${orderId}/presentations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pdfStoragePath: storagePath,
          videoUrl,
          notes,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Erro ao publicar apresentação.");
        return;
      }

      setPdfFile(null);
      setVideoUrl("");
      setNotes("");
      setSuccessMsg("Apresentação publicada, SLA pausado e E-mail 06 enviado!");
      router.refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao publicar.");
    } finally {
      setBusy(false);
    }
  }

  async function handleUploadFinalPackage(e: React.FormEvent) {
    e.preventDefault();
    if (!zipFile) {
      setErrorMsg("Selecione o arquivo .ZIP mestre da entrega final.");
      return;
    }

    setBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const supabase = createSupabaseBrowserClient();
      const zipPath = `${orderId}/norma-entrega-final.zip`;

      const { error: zipErr } = await supabase.storage
        .from("final-packages")
        .upload(zipPath, zipFile, { upsert: true });

      if (zipErr) {
        throw new Error(`Erro no upload do .ZIP: ${zipErr.message}`);
      }

      let brandbookPath: string | null = null;
      if (brandbookFile) {
        brandbookPath = `${orderId}/manual-da-marca.pdf`;
        const { error: pdfErr } = await supabase.storage
          .from("final-packages")
          .upload(brandbookPath, brandbookFile, {
            upsert: true,
            contentType: "application/pdf",
          });
        if (pdfErr) {
          throw new Error(`Erro no upload do manual PDF: ${pdfErr.message}`);
        }
      }

      const res = await fetch(`/api/orders/${orderId}/deliverables`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          zipStoragePath: zipPath,
          brandbookStoragePath: brandbookPath,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Erro ao registrar arquivos finais.");
        return;
      }

      setZipFile(null);
      setBrandbookFile(null);
      setSuccessMsg(
        "Pacote final (.ZIP) salvo em final-packages. Download será liberado ao cliente automaticamente quando status = completed.",
      );
      router.refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao enviar arquivos.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {errorMsg && (
        <div className="rounded-[16px] bg-white p-4 text-xs font-semibold text-navy">
          {errorMsg}
        </div>
      )}
      {successMsg && (
        <div className="rounded-[16px] bg-lime p-4 text-xs font-semibold text-navy">
          {successMsg}
        </div>
      )}

      {status === "meeting_scheduled" && (
        <div className="rounded-[24px] border border-ink/15 bg-[#f4fdeb] p-7 text-ink">
          <SectionTag>AÇÃO OPERACIONAL / MARCO ZERO DO SLA</SectionTag>
          <p className="mt-2 text-sm text-navy/80">
            Ao concluir a reunião de alinhamento, o sistema calcula{" "}
            <strong className="text-navy">{businessDaysSla} dias úteis</strong>{" "}
            a partir do próximo dia útil, transiciona para{" "}
            <code className="font-mono text-denim">in_production</code> e dispara
            o E-mail 05.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={handleCompleteMeeting}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-navy px-6 py-3.5 text-xs font-semibold text-white transition-all hover:scale-[1.02] disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4 text-lime" strokeWidth={1.75} />
            {busy ? "Processando..." : "Concluir reunião e iniciar produção"}
          </button>
        </div>
      )}

      {status === "in_production" && (
        <form
          onSubmit={handlePublishPresentation}
          className="rounded-[24px] border border-border bg-surface p-7 text-ink"
        >
          <SectionTag>
            PUBLICAR APRESENTAÇÃO — RODADA {nextRoundNumber}
            {currentPhase ? ` (${currentPhase.toUpperCase()})` : ""}
          </SectionTag>
          <p className="mt-2 text-xs text-navy/70">
            O upload salva o PDF no bucket privado{" "}
            <code className="font-mono text-denim">stage-presentations</code>,
            congela os dias úteis restantes (pausa de SLA), move para{" "}
            <code className="font-mono text-denim">awaiting_review</code> e
            dispara o E-mail 06.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-navy/75">
                Arquivo PDF da Apresentação *
              </label>
              <input
                type="file"
                accept=".pdf,application/pdf"
                required
                onChange={(e) => setPdfFile(e.target.files?.[0] ?? null)}
                className="mt-1.5 block w-full rounded-[16px] border border-navy/15 bg-surface-muted p-3 text-xs text-navy"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-navy/75">
                Link do Vídeo Explicativo (Loom / Vimeo / YouTube)
              </label>
              <input
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://www.loom.com/share/..."
                className="mt-1.5 w-full rounded-[16px] border border-navy/15 bg-surface-muted px-4 py-3 text-sm text-navy outline-none focus:border-denim focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-navy/75">
                Notas editoriais da apresentação (opcional)
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contexto técnico, racional ou orientações para avaliação..."
                className="mt-1.5 w-full rounded-[16px] border border-navy/15 bg-surface-muted px-4 py-3 text-sm text-navy outline-none focus:border-denim focus:bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-full bg-lime px-6 py-3.5 text-xs font-semibold text-navy transition-all hover:scale-[1.02] hover:bg-accent-hover disabled:opacity-50"
            >
              <FileUp className="h-4 w-4" strokeWidth={1.75} />
              {busy
                ? "Enviando apresentação..."
                : "Publicar apresentação e notificar cliente"}
            </button>
          </div>
        </form>
      )}

      <form
        onSubmit={handleUploadFinalPackage}
        className="rounded-[24px] border border-border bg-surface p-7 text-ink"
      >
        <SectionTag>
          ENTREGA FINAL (BUCKET PRIVADO FINAL-PACKAGES)
          {hasFinalDeliverable ? " — JÁ ENVIADO" : ""}
        </SectionTag>
        <p className="mt-2 text-xs text-navy/70">
          Suba o arquivo mestre <code className="font-mono text-denim">.ZIP</code>{" "}
          e opcionalmente o PDF separado do manual. Por segurança, o cliente só
          consegue baixar quando{" "}
          <code className="font-mono text-denim">
            orders.status === &apos;completed&apos;
          </code>
          .
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-navy/75">
              Pacote Completo (.ZIP) *
            </label>
            <input
              type="file"
              accept=".zip,application/zip"
              required
              onChange={(e) => setZipFile(e.target.files?.[0] ?? null)}
              className="mt-1.5 block w-full rounded-[16px] border border-navy/15 bg-surface-muted p-3 text-xs text-navy"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-navy/75">
              Manual / Guia da Marca (.PDF opcional)
            </label>
            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={(e) => setBrandbookFile(e.target.files?.[0] ?? null)}
              className="mt-1.5 block w-full rounded-[16px] border border-navy/15 bg-surface-muted p-3 text-xs text-navy"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-navy px-6 py-3 text-xs font-semibold text-white transition-all hover:scale-[1.02] disabled:opacity-50"
        >
          <PackageCheck className="h-4 w-4 text-lime" strokeWidth={1.75} />
          {busy ? "Enviando pacote..." : "Salvar arquivos finais no Storage"}
        </button>
      </form>
    </div>
  );
}
