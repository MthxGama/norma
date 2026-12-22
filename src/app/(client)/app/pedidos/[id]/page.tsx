import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, Clock, ExternalLink, Video } from "lucide-react";
import { getPackageBySlug } from "@/lib/catalog";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { BriefingForm } from "@/components/portal/briefing-form";
import { CalScheduler } from "@/components/portal/cal-scheduler";
import { ReviewPanel } from "@/components/portal/review-panel";
import { FinalDownloadPanel } from "@/components/portal/final-download-panel";
import {
  FastTrackBadge,
  formatDatePtBr,
  formatDateTimePtBr,
  SectionTag,
  StatusBadge,
} from "@/components/ui";
import type {
  BriefingRow,
  MeetingRow,
  OrderRow,
  OrderStatus,
  PackageSlug,
  PresentationRow,
  RevisionRow,
} from "@/types/database";

interface ClientOrderWorkspaceProps {
  params: Promise<{ id: string }>;
}

const LINEAR_STEPS: Array<{ status: OrderStatus; label: string }> = [
  { status: "awaiting_briefing", label: "01 / Briefing" },
  { status: "ready_to_schedule", label: "02 / Agendar" },
  { status: "meeting_scheduled", label: "03 / Reunião" },
  { status: "in_production", label: "04 / Produção" },
  { status: "awaiting_review", label: "05 / Análise" },
  { status: "completed", label: "06 / Concluído" },
];

export default async function ClientOrderWorkspacePage({
  params,
}: ClientOrderWorkspaceProps) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: orderData } = await supabase
    .from("orders")
    .select("*")
    .eq("id", id)
    .single();

  if (!orderData || orderData.client_id !== user?.id) {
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
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, email, company_name")
      .eq("id", order.client_id)
      .single(),
    supabase.from("briefings").select("*").eq("order_id", order.id).single(),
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
    order.status === "completed"
      ? supabase
          .from("final_deliverables")
          .select("*")
          .eq("order_id", order.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const briefing = briefingData as BriefingRow | null;
  const meetings = (meetingsData ?? []) as MeetingRow[];
  const latestMeeting = meetings.find((m) => m.status === "scheduled") ?? meetings[0];
  const presentations = (presentationsData ?? []) as PresentationRow[];
  const revisions = (revisionsData ?? []) as RevisionRow[];

  const companyName =
    String(
      (briefing?.base_answers as Record<string, unknown> | undefined)?.brand_name ??
        profile?.company_name ??
        "sua marca",
    ) || "sua marca";

  const activeStepIndex = LINEAR_STEPS.findIndex((s) => s.status === order.status);

  const canReschedule =
    latestMeeting?.status === "scheduled" &&
    new Date(latestMeeting.scheduled_at).getTime() - Date.now() >
      12 * 60 * 60 * 1000;

  return (
    <section className="space-y-6">
      {/* Cabeçalho */}
      <div>
        <Link
          href="/app"
          className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-xs font-medium text-muted hover:border-ink/40 hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
          Meus pedidos
        </Link>

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <StatusBadge
            status={order.status}
            suffix={
              order.status === "meeting_scheduled" && latestMeeting
                ? formatDateTimePtBr(latestMeeting.scheduled_at)
                : order.status === "awaiting_review"
                  ? `RODADA ${Math.min(order.revisions_used + 1, order.revisions_included)} DE ${order.revisions_included}`
                  : undefined
            }
          />
          {order.is_fast_track && <FastTrackBadge />}
          {order.current_phase && (
            <span className="rounded-full bg-surface-alt px-3 py-1 font-mono text-[11px] font-semibold text-ink uppercase">
              FASE:{" "}
              {order.current_phase === "strategy"
                ? "01 / ESTRATÉGIA"
                : "02 / SISTEMA VISUAL"}
            </span>
          )}
        </div>

        <h1 className="mt-3 text-[clamp(1.75rem,3vw,2.25rem)] leading-[1.15] font-bold tracking-[-0.025em] text-ink">
          {pkg?.name ?? order.package_slug} — {companyName}
        </h1>
        <p className="mt-1 font-mono text-xs text-muted tabular-nums">
          Pedido #{order.id.slice(0, 8).toUpperCase()} • SLA:{" "}
          {order.business_days_sla} dias úteis após alinhamento
          {order.due_date ? ` • Previsão: ${formatDatePtBr(order.due_date)}` : ""}
        </p>
      </div>

      {/* Trilha Linear (6 Etapas) */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
        {LINEAR_STEPS.map((step, idx) => {
          const isCurrent = idx === activeStepIndex;
          const isCompleted = activeStepIndex > idx;
          return (
            <div
              key={step.status}
              className={`rounded-full border px-3 py-2 text-center font-mono text-[11px] font-semibold tracking-[0.04em] uppercase ${
                isCurrent
                  ? "border-ink bg-ink text-white"
                  : isCompleted
                    ? "border-cyan/30 bg-[#d4faf8] text-ink"
                    : "border-border bg-surface text-subtle"
              }`}
            >
              {step.label}
            </div>
          );
        })}
      </div>

      {/* ESTADO 01: awaiting_briefing */}
      {order.status === "awaiting_briefing" && briefing && (
        <div className="space-y-6">
          <div className="rounded-[24px] border border-border bg-surface p-7 text-ink sm:p-8">
            <SectionTag>01 / BRIEFING PENDENTE</SectionTag>
            <h2 className="mt-2 text-2xl font-bold tracking-[-0.02em]">
              Vamos estruturar a base do seu projeto.
            </h2>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-navy/80">
              Seu pedido de <strong className="text-navy">{pkg?.name}</strong>{" "}
              está confirmado. Antes de agendar nossa reunião de alinhamento,
              preencha o formulário abaixo com atenção. É a partir dele que
              estudamos o seu negócio para chegarmos à chamada com direcionamento
              claro.
            </p>
            <p className="mt-4 rounded-[16px] bg-white/75 px-4 py-3 text-xs font-medium text-navy">
              A agenda da reunião de alinhamento (45 a 60 min) será liberada
              automaticamente assim que você enviar este formulário. Seu progresso
              é salvo a cada resposta.
            </p>
          </div>

          <BriefingForm
            orderId={order.id}
            packageSlug={order.package_slug as PackageSlug}
            initialBriefing={briefing}
          />
        </div>
      )}

      {/* ESTADO 02: ready_to_schedule */}
      {order.status === "ready_to_schedule" && briefing && (
        <div className="space-y-6">
          <div className="rounded-[24px] border border-border bg-surface p-7 text-ink sm:p-8">
            <SectionTag>02 / AGENDAR ALINHAMENTO</SectionTag>
            <h2 className="mt-2 text-2xl font-bold tracking-[-0.02em]">
              Briefing recebido. Escolha o melhor horário para conversarmos.
            </h2>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-navy/80">
              Recebemos suas respostas e referências para a marca{" "}
              <strong className="text-navy">{companyName}</strong>. Agora,
              selecione um horário abaixo para a nossa reunião de alinhamento
              (duração de 45 a 60 minutos). O prazo de{" "}
              <strong className="text-navy">
                {order.business_days_sla} dias úteis
              </strong>{" "}
              começa a contar no primeiro dia útil após a realização desta chamada.
            </p>
          </div>

          <CalScheduler
            orderId={order.id}
            clientEmail={profile?.email ?? user?.email ?? ""}
            clientName={profile?.full_name || companyName}
            briefingSubmitted={briefing.status === "submitted"}
          />
        </div>
      )}

      {/* ESTADO 03: meeting_scheduled */}
      {order.status === "meeting_scheduled" && (
        <div className="rounded-[24px] bg-ink p-8 text-white">
          <SectionTag light>
            03 / REUNIÃO CONFIRMADA —{" "}
            {formatDateTimePtBr(latestMeeting?.scheduled_at)}
          </SectionTag>
          <h2 className="mt-3 text-2xl font-bold tracking-[-0.02em]">
            Tudo certo para o nosso alinhamento.
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-white/85">
            Nossa conversa está marcada para{" "}
            <strong className="text-lime">
              {formatDateTimePtBr(latestMeeting?.scheduled_at)}
            </strong>
            . Já estamos revisando o seu briefing para aproveitar ao máximo o tempo
            da chamada.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            {latestMeeting?.meeting_url && (
              <a
                href={latestMeeting.meeting_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-lime px-6 py-3 text-xs font-semibold text-navy transition-transform hover:scale-[1.02]"
              >
                <Video className="h-4 w-4" strokeWidth={1.75} />
                Entrar na videoconferência
                <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
              </a>
            )}
            <span className="inline-flex items-center gap-2 rounded-full bg-navy/40 px-4 py-2 text-xs text-white/85">
              <Calendar className="h-3.5 w-3.5 text-lime" strokeWidth={1.75} />
              {canReschedule
                ? "Reagendamento liberado (> 12h de antecedência)."
                : "Reagendamento bloqueado (menos de 12h para a reunião)."}
            </span>
          </div>
        </div>
      )}

      {/* ESTADO 04: in_production */}
      {order.status === "in_production" && (
        <div className="rounded-[24px] border border-border bg-surface p-8 text-ink">
          <SectionTag>04 / EM PRODUÇÃO</SectionTag>
          <h2 className="mt-2 text-2xl font-bold tracking-[-0.02em]">
            Projeto em desenvolvimento.
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-navy/75">
            Concluímos o alinhamento e iniciamos a construção do seu projeto. A
            previsão oficial para a apresentação é{" "}
            <strong className="text-navy">
              {formatDatePtBr(order.due_date)}
            </strong>{" "}
            ({order.business_days_sla} dias úteis).
          </p>
          <div className="mt-6 inline-flex items-center gap-2.5 rounded-full bg-lime px-5 py-2.5 text-xs font-semibold text-navy tabular-nums">
            <Clock className="h-4 w-4" strokeWidth={1.75} />
            <span>
              Previsão: {formatDatePtBr(order.due_date)} • Revisões nesta etapa:{" "}
              {order.revisions_used} de {order.revisions_included}
            </span>
          </div>
        </div>
      )}

      {/* ESTADO 05: awaiting_review */}
      {order.status === "awaiting_review" && (
        <div className="space-y-6">
          <div className="rounded-[24px] border border-border bg-surface p-7 text-ink sm:p-8">
            <SectionTag>
              05 / AGUARDANDO SUA ANÁLISE — RODADA{" "}
              {Math.min(order.revisions_used + 1, order.revisions_included)} DE{" "}
              {order.revisions_included}
            </SectionTag>
            <h2 className="mt-2 text-2xl font-bold tracking-[-0.02em]">
              Sua apresentação está pronta.
            </h2>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-navy/80">
              Assista ao vídeo explicativo e revise o PDF de apresentação com calma.
              Caso precise de ajustes, concentre todas as observações em um único
              envio abaixo para mantermos a coerência do sistema visual.
            </p>
            <p className="mt-4 inline-flex rounded-full bg-navy px-4 py-1.5 text-xs font-semibold text-lime">
              SLA pausado enquanto aguarda sua análise (aprovação tácita após 10
              dias úteis sem retorno).
            </p>
          </div>

          <ReviewPanel
            orderId={order.id}
            packageSlug={order.package_slug as PackageSlug}
            currentPhase={order.current_phase}
            basePriceCents={order.base_price_cents}
            revisionsIncluded={order.revisions_included}
            revisionsUsed={order.revisions_used}
            presentations={presentations}
            revisions={revisions}
          />
        </div>
      )}

      {/* ESTADO 06: completed */}
      {order.status === "completed" && (
        <div className="space-y-6">
          <div className="rounded-[24px] bg-ink p-8 text-white">
            <SectionTag light>06 / CONCLUÍDO</SectionTag>
            <h2 className="mt-2 text-2xl font-bold tracking-[-0.02em]">
              Projeto aprovado e arquivos liberados.
            </h2>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-white/85">
              Obrigado por construir com a Norma. Todos os arquivos finais, versões
              exportadas e o guia da marca{" "}
              <strong className="text-lime">{companyName}</strong> estão organizados
              na pasta abaixo.
            </p>
          </div>

          <FinalDownloadPanel
            orderId={order.id}
            hasDeliverable={Boolean(deliverable?.zip_storage_path)}
            hasBrandbook={Boolean(deliverable?.brandbook_storage_path)}
          />
        </div>
      )}

      {/* Visualização somente leitura do briefing enviado */}
      {order.status !== "awaiting_briefing" && briefing && (
        <details className="overflow-hidden rounded-[24px] border border-border bg-surface text-ink">
          <summary className="cursor-pointer px-7 py-5 text-sm font-bold hover:bg-surface-muted">
            Ver briefing enviado (somente leitura)
          </summary>
          <div className="border-t border-navy/10 p-7">
            <BriefingForm
              orderId={order.id}
              packageSlug={order.package_slug as PackageSlug}
              initialBriefing={briefing}
            />
          </div>
        </details>
      )}
    </section>
  );
}
