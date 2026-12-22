"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Lock, Zap } from "lucide-react";
import {
  CHECKOUT_ADDONS,
  calculateAddonPriceCents,
  calculateOrderTotals,
  type PackageDefinition,
} from "@/lib/catalog";
import { formatBrlFromCents, SectionTag } from "@/components/ui";

interface CheckoutFormProps {
  pkg: PackageDefinition;
  fastTrackAvailable: boolean;
}

export function CheckoutForm({ pkg, fastTrackAvailable }: CheckoutFormProps) {
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<"PIX" | "CREDIT_CARD">("PIX");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [taxId, setTaxId] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [simulatedMsg, setSimulatedMsg] = useState<string | null>(null);

  const eligibleAddons = useMemo(
    () => CHECKOUT_ADDONS.filter((addon) => addon.availableFor.includes(pkg.slug)),
    [pkg.slug],
  );

  const totals = useMemo(
    () => calculateOrderTotals(pkg, selectedAddons),
    [pkg, selectedAddons],
  );

  function toggleAddon(slug: string) {
    if (slug === "fast-track" && !fastTrackAvailable) return;
    setSelectedAddons((prev) =>
      prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug],
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSimulatedMsg(null);

    if (!termsAccepted) {
      setErrorMsg(
        "Você precisa marcar o aceite dos Termos de Contratação e Escopo da Norma.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageSlug: pkg.slug,
          addonSlugs: selectedAddons,
          paymentMethod,
          customer: {
            fullName,
            email,
            companyName,
            taxId,
          },
          termsAccepted: true,
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        checkoutUrl?: string;
        simulated?: boolean;
        gatewayPaymentId?: string;
      };

      if (!res.ok) {
        setErrorMsg(data.error ?? "Não foi possível iniciar o checkout.");
        return;
      }

      if (data.simulated) {
        setSimulatedMsg(
          `Checkout simulado criado (${data.gatewayPaymentId}). Configure ASAAS_API_KEY no .env.local para cobranças reais via Pix e Cartão.`,
        );
        return;
      }

      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      }
    } catch {
      setErrorMsg("Erro de comunicação ao processar o checkout. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* COLUNA PRINCIPAL (7 cols) */}
      <div className="space-y-6 lg:col-span-7">
        {/* 01 / DADOS DO CONTRATANTE */}
        <section className="rounded-[24px] border border-border bg-surface p-7 text-ink sm:p-8">
          <SectionTag>01 / DADOS DO CONTRATANTE</SectionTag>
          <p className="mt-2 text-sm text-navy/70">
            O acesso à Área do Cliente será enviado automaticamente para este e-mail
            após a confirmação do pagamento.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="fullName"
                className="block text-xs font-semibold text-navy/75"
              >
                Nome completo *
              </label>
              <input
                id="fullName"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ex.: Mariana Silva"
                className="mt-1.5 w-full rounded-[16px] border border-navy/15 bg-surface-muted px-4 py-3 text-sm text-navy outline-none focus:border-denim focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="email"
                className="block text-xs font-semibold text-navy/75"
              >
                E-mail *
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="mariana@empresa.com.br"
                className="mt-1.5 w-full rounded-[16px] border border-navy/15 bg-surface-muted px-4 py-3 text-sm text-navy outline-none focus:border-denim focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="taxId"
                className="block text-xs font-semibold text-navy/75"
              >
                CPF ou CNPJ *
              </label>
              <input
                id="taxId"
                type="text"
                required
                value={taxId}
                onChange={(e) => setTaxId(e.target.value)}
                placeholder="00.000.000/0001-00"
                className="mt-1.5 w-full rounded-[16px] border border-navy/15 bg-surface-muted px-4 py-3 text-sm text-navy tabular-nums outline-none focus:border-denim focus:bg-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="companyName"
                className="block text-xs font-semibold text-navy/75"
              >
                Nome da marca ou empresa *
              </label>
              <input
                id="companyName"
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Ex.: Atelier Vértice"
                className="mt-1.5 w-full rounded-[16px] border border-navy/15 bg-surface-muted px-4 py-3 text-sm text-navy outline-none focus:border-denim focus:bg-white"
              />
            </div>
          </div>
        </section>

        {/* 02 / ADICIONAIS OPCIONAIS (ORDER BUMPS) */}
        <section className="rounded-[24px] border border-border bg-surface p-7 text-ink sm:p-8">
          <SectionTag>02 / ADICIONAIS DE ESCOPO (OPCIONAL)</SectionTag>
          <p className="mt-2 text-sm text-navy/70">
            Todo adicional visual acrescenta +2 dias úteis ao prazo padrão, exceto
            quando a Entrega Prioritária (Fast-Track) está selecionada.
          </p>

          <div className="mt-6 space-y-3">
            {eligibleAddons.map((addon) => {
              const isSelected = selectedAddons.includes(addon.slug);
              const isFastTrack = addon.slug === "fast-track";
              const disabled = isFastTrack && !fastTrackAvailable;
              const addonPrice = calculateAddonPriceCents(pkg, addon);

              return (
                <button
                  key={addon.slug}
                  type="button"
                  disabled={disabled}
                  onClick={() => toggleAddon(addon.slug)}
                  className={`flex w-full items-start justify-between gap-4 rounded-[18px] border p-4 text-left transition-all duration-200 ${
                    disabled
                      ? "cursor-not-allowed border-navy/10 bg-surface-muted opacity-55"
                      : isSelected
                        ? "border-denim bg-denim/8"
                        : "border-navy/10 bg-surface-muted hover:border-denim/50"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        isSelected
                          ? "border-navy bg-lime text-navy"
                          : "border-navy/30 bg-white"
                      }`}
                    >
                      {isSelected && <Check className="h-3.5 w-3.5" strokeWidth={2.25} />}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-navy">
                          {addon.name}
                        </span>
                        {isFastTrack && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-lime px-2.5 py-0.5 text-[10px] font-semibold text-navy uppercase tabular-nums">
                            <Zap className="h-3 w-3" strokeWidth={1.75} />
                            {fastTrackAvailable
                              ? `${pkg.businessDaysSla} → ${pkg.fastTrackBusinessDaysSla} DIAS ÚTEIS`
                              : "VAGA SEMANAL ESGOTADA"}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-navy/70">
                        {addon.description}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <p className="text-sm font-bold text-navy">
                      + {formatBrlFromCents(addonPrice)}
                    </p>
                    {!isFastTrack && (
                      <p className="mt-0.5 text-[11px] font-medium text-navy/60">
                        {totals.isFastTrack ? "+0 dias (Fast-Track)" : "+2 dias úteis"}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 03 / FORMA DE PAGAMENTO */}
        <section className="rounded-[24px] border border-border bg-surface p-7 text-ink sm:p-8">
          <SectionTag>03 / FORMA DE PAGAMENTO</SectionTag>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {(
              [
                {
                  id: "PIX",
                  label: "Pix (Baixa imediata)",
                  note: "Acesso liberado automaticamente em segundos.",
                },
                {
                  id: "CREDIT_CARD",
                  label: "Cartão de Crédito",
                  note: "Aprovação online segura via gateway.",
                },
              ] as const
            ).map((method) => (
              <button
                key={method.id}
                type="button"
                onClick={() => setPaymentMethod(method.id)}
                className={`rounded-[18px] border p-4 text-left transition-all duration-200 ${
                  paymentMethod === method.id
                    ? "border-denim bg-denim text-white"
                    : "border-navy/10 bg-surface-muted text-navy hover:border-denim/50"
                }`}
              >
                <p className="text-sm font-bold">{method.label}</p>
                <p
                  className={`mt-1 text-xs ${
                    paymentMethod === method.id ? "text-white/80" : "text-navy/70"
                  }`}
                >
                  {method.note}
                </p>
              </button>
            ))}
          </div>
        </section>

        {/* 04 / BLOCO DE ACEITE NO CHECKOUT */}
        <section className="rounded-[24px] border border-border bg-surface p-7 text-ink sm:p-8">
          <SectionTag>04 / RESUMO E ACEITE CONTRATUAL</SectionTag>
          <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-navy/75">
            <li>
              <strong className="text-navy">Escopo fechado:</strong> Esta contratação
              cobre exclusivamente os entregáveis descritos no pacote selecionado e
              eventuais adicionais marcados neste carrinho.
            </li>
            <li>
              <strong className="text-navy">Início do prazo:</strong> O cronograma em
              dias úteis começa a contar no primeiro dia útil após a reunião de
              alinhamento (realizada depois do envio do briefing).
            </li>
            <li>
              <strong className="text-navy">Revisões:</strong> Estão inclusas até 2
              rodadas consolidadas de ajuste dentro da direção conceitual apresentada
              (no Branding Completo, 2 na estratégia e 2 no visual).
            </li>
            <li>
              <strong className="text-navy">Exclusões:</strong> Naming (criação de
              nome), registro de marca no INPI, pacotes ou gestão de redes sociais,
              redação de legendas e impressão física não fazem parte do serviço.
            </li>
          </ul>

          <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-[16px] bg-surface-muted p-4 text-sm text-navy">
            <input
              type="checkbox"
              checked={termsAccepted}
              onChange={(e) => setTermsAccepted(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-denim"
            />
            <span>
              Li e concordo com os{" "}
              <Link
                href="/termos"
                target="_blank"
                className="font-semibold text-denim underline underline-offset-4 hover:text-navy"
              >
                Termos de Contratação e Escopo da Norma
              </Link>
              .
            </span>
          </label>
        </section>
      </div>

      {/* RESUMO FIXO LATERAL (5 cols) — Card Ink de Alto Contraste */}
      <aside className="lg:col-span-5">
        <div className="sticky top-24 overflow-hidden rounded-[28px] border border-ink bg-ink p-7 text-white shadow-window sm:p-8">
          <span className="inline-flex rounded-full bg-white/10 px-3 py-1 font-mono text-[11px] font-medium tracking-[0.1em] text-lime uppercase">
            Resumo do pedido
          </span>
          <h2 className="mt-3 text-2xl font-bold tracking-[-0.02em] text-white">
            {pkg.name}
          </h2>
          <p className="mt-1 text-sm text-white/70">{pkg.conceptualProposal}</p>

          <div className="mt-6 space-y-3 rounded-[20px] border border-white/10 bg-white/[0.05] p-5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-white/70">Pacote base</span>
              <span className="font-semibold tabular-nums">
                {formatBrlFromCents(totals.basePriceCents)}
              </span>
            </div>

            {totals.selectedAddons.map((addon) => (
              <div
                key={addon.slug}
                className="flex items-center justify-between text-xs"
              >
                <span className="text-white/75">+ {addon.name}</span>
                <span className="font-semibold tabular-nums">
                  {formatBrlFromCents(addon.price_cents)}
                </span>
              </div>
            ))}

            <div className="flex items-center justify-between border-t border-white/12 pt-3">
              <span className="font-bold text-white">Total a pagar</span>
              <span className="text-2xl font-bold text-lime tabular-nums">
                {formatBrlFromCents(totals.totalPriceCents)}
              </span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-[16px] border border-white/10 bg-white/[0.05] p-3.5">
              <p className="text-white/60">SLA após reunião</p>
              <p className="mt-1 text-base font-bold text-white tabular-nums">
                {totals.businessDaysSla} dias úteis
              </p>
            </div>
            <div className="rounded-[16px] border border-white/10 bg-white/[0.05] p-3.5">
              <p className="text-white/60">Revisões inclusas</p>
              <p className="mt-1 text-base font-bold text-white">
                {pkg.hasTwoPhases ? "2 + 2 fases" : "2 rodadas"}
              </p>
            </div>
          </div>

          {errorMsg && (
            <div className="mt-5 rounded-[16px] bg-lime p-4 text-xs font-semibold text-ink">
              {errorMsg}
            </div>
          )}

          {simulatedMsg && (
            <div className="mt-5 rounded-[16px] bg-white p-4 text-xs text-ink">
              {simulatedMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="relative mt-6 flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-full border border-white/70 bg-cta px-6 text-sm font-semibold text-ink shadow-floating transition-all duration-200 hover:scale-[1.01] hover:bg-accent-hover disabled:opacity-50"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-4 top-0.5 h-1/2 rounded-full bg-gradient-to-b from-white/70 to-transparent"
            />
            <Lock className="relative h-4 w-4" strokeWidth={1.75} />
            <span className="relative">
              {submitting
                ? "Gerando pagamento..."
                : `Finalizar (${formatBrlFromCents(totals.totalPriceCents)})`}
            </span>
            <ArrowUpRight className="relative h-4 w-4" strokeWidth={1.75} />
          </button>

          <p className="mt-3 text-center text-xs text-white/55">
            Ambiente criptografado • Área do Cliente liberada na confirmação
          </p>
        </div>
      </aside>
    </form>
  );
}
