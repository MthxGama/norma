import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getPackageBySlug } from "@/lib/catalog";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminOrderActions } from "@/components/admin/admin-order-actions";
import { BriefingReader } from "@/components/admin/briefing-reader";
import {
  FastTrackBadge,
  formatBrlFromCents,
  formatDatePtBr,
  formatDateTimePtBr,
  SectionTag,
  StatusBadge,
} from "@/components/ui";
import type {
  BriefingRow,
  MeetingRow,
  OrderAddonSnapshot,
  OrderRow,
  OrderStatusEventRow,
  PackageSlug,
  PresentationRow,
  RevisionRow,
} from "@/types/database";

interface AdminOrderDetailProps {
  params: Promise<{ id: string }>;
}

export default async function AdminOrderDetailPage({
  params,
}: AdminOrderDetailProps) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();

  const { data: orderData } = await supabase
    .from("orders")
    .select("*")
    .eq("id", id)
    .single();

  if (!orderData) {
    notFound();
  }

  const order = orderData as OrderRow;
  const pkg = getPackageBySlug(order.package_slug);

  const [
    { data: profile },
    { data: briefingData },
    { data: meetingsData },
    { data: presentationsData },
    { data: revisionsData },
    { data: deliverable },
    { data: eventsData },
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", order.client_id).single(),
    supabase.from("briefings").select("*").eq("order_id", order.id).maybeSingle(),
    supabase
      .from("meetings")
      .select("*")
      .eq("order_id", order.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("presentations")
      .select("*")
      .eq("order_id", order.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("revisions")
      .select("*")
      .eq("order_id", order.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("final_deliverables")
      .select("*")
      .eq("order_id", order.id)
      .maybeSingle(),
    supabase
      .from("order_status_events")
      .select("*")
      .eq("order_id", order.id)
      .order("created_at", { ascending: false }),
  ]);

  const briefing = briefingData as BriefingRow | null;
  const meetings = (meetingsData ?? []) as MeetingRow[];
  const presentations = (presentationsData ?? []) as PresentationRow[];
  const revisions = (revisionsData ?? []) as RevisionRow[];
  const events = (eventsData ?? []) as OrderStatusEventRow[];
  const brandTitle = String(
    (briefing?.base_answers as Record<string, unknown> | undefined)?.brand_name ??
      profile?.company_name ??
      profile?.full_name ??
      "Cliente",
  );
  const stage = order.current_phase ?? "visual";
  const nextRoundNumber =
    presentations.filter((p) => p.stage === stage).length + 1;

  return (
    <section className="space-y-6">
      <div>
        <Link
          href="/admin"
          className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-xs font-medium text-muted hover:border-ink/40 hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
          Fila de produção
        </Link>

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <StatusBadge status={order.status} />
          {order.is_fast_track && <FastTrackBadge />}
          {order.current_phase && (
            <span className="rounded-full bg-surface-alt px-3 py-1 font-mono text-[11px] font-semibold text-ink uppercase">
              FASE: {order.current_phase}
            </span>
          )}
        </div>

        <h1 className="mt-3 text-[clamp(1.75rem,3vw,2.25rem)] leading-[1.15] font-bold tracking-[-0.025em] text-ink">
          {brandTitle} — {pkg?.name ?? order.package_slug}
        </h1>
        <p className="mt-1 font-mono text-xs text-muted tabular-nums">
          Pedido #{order.id.slice(0, 8).toUpperCase()} • {profile?.email} • Total:{" "}
          {formatBrlFromCents(order.total_price_cents)} • SLA:{" "}
          {order.business_days_sla} dias úteis • Entrega:{" "}
          {formatDatePtBr(order.due_date)}
        </p>
      </div>

      <AdminOrderActions
        orderId={order.id}
        status={order.status}
        currentPhase={order.current_phase}
        businessDaysSla={order.business_days_sla}
        nextRoundNumber={nextRoundNumber}
        hasFinalDeliverable={Boolean(deliverable?.zip_storage_path)}
      />

      {/* Metadados + Reuniões */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-[24px] border border-border bg-surface p-7 text-ink">
          <SectionTag>ESCOPO CONTRATADO E ADICIONAIS</SectionTag>
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-navy/70">Pacote base</dt>
              <dd className="font-semibold tabular-nums">
                {formatBrlFromCents(order.base_price_cents)}
              </dd>
            </div>
            {(order.addons as OrderAddonSnapshot[]).map((addon) => (
              <div key={addon.slug} className="flex justify-between text-xs">
                <dt className="text-navy/75">+ {addon.name}</dt>
                <dd className="font-semibold tabular-nums">
                  {formatBrlFromCents(addon.price_cents)}
                </dd>
              </div>
            ))}
            <div className="flex justify-between border-t border-navy/10 pt-3 font-bold">
              <dt>Total</dt>
              <dd className="tabular-nums">
                {formatBrlFromCents(order.total_price_cents)}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-[24px] bg-ink p-7 text-white">
          <SectionTag light>REUNIÕES DE ALINHAMENTO (CAL.COM)</SectionTag>
          {meetings.length === 0 ? (
            <p className="mt-4 text-xs text-white/75">
              Nenhuma reunião agendada ainda.
            </p>
          ) : (
            <ul className="mt-4 space-y-3 text-xs">
              {meetings.map((m) => (
                <li key={m.id} className="rounded-[16px] border border-white/10 bg-white/[0.06] p-4">
                  <div className="flex justify-between font-semibold tabular-nums">
                    <span className="rounded-full bg-lime px-2.5 py-0.5 text-[10px] text-navy uppercase">
                      {m.status}
                    </span>
                    <span>{formatDateTimePtBr(m.scheduled_at)}</span>
                  </div>
                  {m.meeting_url && (
                    <a
                      href={m.meeting_url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-block font-semibold text-lime underline"
                    >
                      {m.meeting_url}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Leitura Editorial Estruturada do Briefing */}
      <div className="rounded-[24px] border border-border bg-surface p-7 text-ink sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-navy/10 pb-4">
          <SectionTag>
            BRIEFING COMPLETO ({briefing?.status?.toUpperCase() ?? "AUSENTE"})
          </SectionTag>
          {briefing?.submitted_at && (
            <span className="rounded-full bg-surface-muted px-3 py-1 text-xs font-semibold text-navy/70 tabular-nums">
              Enviado em {formatDateTimePtBr(briefing.submitted_at)}
            </span>
          )}
        </div>

        {briefing ? (
          <BriefingReader
            briefing={briefing}
            packageSlug={order.package_slug as PackageSlug}
          />
        ) : (
          <p className="text-xs text-navy/60">Sem briefing vinculado.</p>
        )}
      </div>

      {/* Histórico */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-[24px] border border-border bg-surface p-7 text-ink">
          <SectionTag>APRESENTAÇÕES PUBLICADAS ({presentations.length})</SectionTag>
          <div className="mt-4 space-y-3">
            {presentations.map((pres) => (
              <div
                key={pres.id}
                className="rounded-[16px] bg-surface-muted p-4 text-xs"
              >
                <div className="flex justify-between font-semibold tabular-nums">
                  <span className="text-denim uppercase">
                    {pres.stage} — Rodada {pres.round_number}
                  </span>
                  <span className="text-navy/60">
                    {formatDateTimePtBr(pres.created_at)}
                  </span>
                </div>
                <p className="mt-1 font-mono text-navy/70">
                  PDF: {pres.pdf_storage_path}
                </p>
                {pres.video_url && (
                  <a
                    href={pres.video_url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-block font-semibold text-denim underline"
                  >
                    Vídeo explicativo
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[24px] border border-border bg-surface p-7 text-ink">
          <SectionTag>REVISÕES DO CLIENTE ({revisions.length})</SectionTag>
          <div className="mt-4 space-y-3">
            {revisions.map((rev) => (
              <div
                key={rev.id}
                className="rounded-[16px] bg-surface-muted p-4 text-xs"
              >
                <div className="flex justify-between font-semibold tabular-nums">
                  <span className="text-denim">
                    RODADA {rev.round_number}
                    {rev.is_paid_extra ? " (EXTRA PAGA)" : ""}
                  </span>
                  <span className="text-navy/60">
                    {formatDateTimePtBr(rev.created_at)}
                  </span>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-navy">
                  {rev.feedback_text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Trilha de Auditoria de Status */}
      {events.length > 0 && (
        <div className="rounded-[24px] border border-border bg-surface p-7 text-ink">
          <SectionTag>TRILHA DE AUDITORIA ({events.length})</SectionTag>
          <div className="mt-4 divide-y divide-navy/10">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs"
              >
                <span className="font-semibold text-navy">
                  {ev.from_status ? `${ev.from_status} → ` : ""}
                  <span className="text-denim">{ev.to_status}</span>
                  {ev.to_phase ? ` (${ev.to_phase})` : ""}
                </span>
                <span className="text-navy/60 tabular-nums">
                  {ev.source} • {formatDateTimePtBr(ev.created_at)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
