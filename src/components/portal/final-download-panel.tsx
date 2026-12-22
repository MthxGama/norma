"use client";

import { useState } from "react";
import { Download, FileText, PackagePlus } from "lucide-react";
import { SectionTag } from "@/components/ui";

interface FinalDownloadPanelProps {
  orderId: string;
  hasDeliverable: boolean;
  hasBrandbook: boolean;
}

export function FinalDownloadPanel({
  orderId,
  hasDeliverable,
  hasBrandbook,
}: FinalDownloadPanelProps) {
  const [loadingAsset, setLoadingAsset] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [addonMsg, setAddonMsg] = useState<string | null>(null);

  async function handleDownload(asset: "zip" | "brandbook") {
    setLoadingAsset(asset);
    setErrorMsg(null);
    try {
      const res = await fetch(
        `/api/orders/${orderId}/deliverables?asset=${asset}`,
      );
      const data = (await res.json()) as { signedUrl?: string; error?: string };
      if (!res.ok || !data.signedUrl) {
        setErrorMsg(data.error ?? "Erro ao gerar link de download.");
        return;
      }
      window.location.href = data.signedUrl;
    } finally {
      setLoadingAsset(null);
    }
  }

  async function handlePostPurchaseAddon(addonType: "packaging-sku" | "signage-kit") {
    setErrorMsg(null);
    setAddonMsg(null);
    const res = await fetch("/api/orders/extra-addon", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, addonType, paymentMethod: "PIX" }),
    });
    const data = (await res.json()) as {
      checkoutUrl?: string;
      simulated?: boolean;
      error?: string;
    };
    if (!res.ok) {
      setErrorMsg(data.error ?? "Erro ao gerar contratação do adicional.");
      return;
    }
    if (data.simulated) {
      setAddonMsg("Cobrança adicional simulada com sucesso.");
      return;
    }
    if (data.checkoutUrl) {
      window.location.href = data.checkoutUrl;
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-[24px] border border-border bg-surface p-7 text-ink sm:p-8">
        <SectionTag>PACOTE DE ENTREGA FINAL</SectionTag>
        {hasDeliverable ? (
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={loadingAsset !== null}
              onClick={() => handleDownload("zip")}
              className="inline-flex items-center gap-2 rounded-full bg-lime px-6 py-3.5 text-sm font-semibold text-navy transition-all hover:scale-[1.02] hover:bg-accent-hover disabled:opacity-50"
            >
              <Download className="h-4 w-4" strokeWidth={1.75} />
              {loadingAsset === "zip"
                ? "Gerando link seguro..."
                : "Baixar Pacote Completo (.ZIP)"}
            </button>

            {hasBrandbook && (
              <button
                type="button"
                disabled={loadingAsset !== null}
                onClick={() => handleDownload("brandbook")}
                className="inline-flex items-center gap-2 rounded-full bg-navy px-5 py-3.5 text-sm font-semibold text-white transition-all hover:scale-[1.02] disabled:opacity-50"
              >
                <FileText className="h-4 w-4 text-lime" strokeWidth={1.75} />
                Baixar Manual / Guia (PDF)
              </button>
            )}
          </div>
        ) : (
          <p className="mt-4 text-sm text-navy/75">
            Projeto aprovado! O estúdio está finalizando o empacotamento do arquivo
            mestre <code className="font-mono text-denim">.ZIP</code> — você receberá
            o aviso por e-mail assim que estiver disponível.
          </p>
        )}

        {errorMsg && (
          <div className="mt-4 rounded-[16px] bg-navy p-4 text-xs font-medium text-lime">
            {errorMsg}
          </div>
        )}
      </div>

      {/* Adicionais Pós-Contratação */}
      <div className="rounded-[24px] border border-border bg-surface p-7 text-ink sm:p-8">
        <SectionTag>DESDOBRAMENTOS PÓS-APROVAÇÃO (OPCIONAL)</SectionTag>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="flex flex-col justify-between rounded-[20px] bg-surface-muted p-6">
            <div>
              <p className="text-base font-bold text-navy">
                Aplicação em Embalagem ou Rótulo (por SKU)
              </p>
              <span className="mt-2 inline-flex rounded-full bg-lime px-3 py-0.5 text-xs font-semibold text-navy tabular-nums">
                + R$ 650
              </span>
              <p className="mt-3 text-xs leading-relaxed text-navy/75">
                Desdobramento da identidade aprovada sobre faca técnica (dieline)
                fornecida pelo cliente.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handlePostPurchaseAddon("packaging-sku")}
              className="mt-5 inline-flex items-center justify-center gap-2 rounded-full bg-navy px-5 py-2.5 text-xs font-semibold text-white transition-all hover:scale-[1.02]"
            >
              <PackagePlus className="h-3.5 w-3.5 text-lime" strokeWidth={1.75} />
              Contratar desdobramento
            </button>
          </div>

          <div className="flex flex-col justify-between rounded-[20px] bg-surface-muted p-6">
            <div>
              <p className="text-base font-bold text-navy">
                Enxoval de Sinalização, Frota ou Uniforme
              </p>
              <span className="mt-2 inline-flex rounded-full bg-lime px-3 py-0.5 text-xs font-semibold text-navy tabular-nums">
                + R$ 500
              </span>
              <p className="mt-3 text-xs leading-relaxed text-navy/75">
                Layout técnico de aplicação da nova marca em até 3 itens físicos.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handlePostPurchaseAddon("signage-kit")}
              className="mt-5 inline-flex items-center justify-center gap-2 rounded-full bg-navy px-5 py-2.5 text-xs font-semibold text-white transition-all hover:scale-[1.02]"
            >
              <PackagePlus className="h-3.5 w-3.5 text-lime" strokeWidth={1.75} />
              Contratar enxoval
            </button>
          </div>
        </div>
        {addonMsg && (
          <p className="mt-4 rounded-[12px] bg-lime/40 px-4 py-2 text-xs font-semibold text-navy">
            {addonMsg}
          </p>
        )}
      </div>
    </div>
  );
}
