import Link from "next/link";
import { getPackageBySlug } from "@/lib/catalog";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  FastTrackBadge,
  formatBrlFromCents,
  formatDatePtBr,
  ORDER_STATUS_META,
  SectionTag,
  StatusBadge,
} from "@/components/ui";
import type { OrderStatus } from "@/types/database";

const QUEUE_STATUSES: OrderStatus[] = [
  "awaiting_briefing",
  "ready_to_schedule",
  "meeting_scheduled",
  "in_production",
  "awaiting_review",
  "completed",
];

export default async function AdminQueuePage() {
  const supabase = await createSupabaseServerClient();
  const { data: orders } = await supabase
    .from("orders")
    .select("*, profiles!inner(full_name, email, company_name)")
    .neq("status", "canceled")
    .order("is_fast_track", { ascending: false })
    .order("due_date", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: true });

  const allOrders = orders ?? [];

  return (
    <section className="space-y-6">
      <div className="border-b border-border pb-6">
        <SectionTag>OPERAÇÃO DO ESTÚDIO</SectionTag>
        <h1 className="mt-2 text-[clamp(1.75rem,3vw,2.25rem)] leading-[1.15] font-bold tracking-[-0.025em] text-ink">
          Fila de Produção
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          Pedidos priorizados por Fast-Track e data oficial de entrega (SLA em
          dias úteis).
        </p>
      </div>

      {/* KPIs por etapa */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {QUEUE_STATUSES.map((st) => {
          const count = allOrders.filter((o) => o.status === st).length;
          return (
            <div
              key={st}
              className="rounded-[20px] border border-border bg-surface p-5 text-ink"
            >
              <p className="font-mono text-[10px] font-semibold tracking-[0.08em] text-muted uppercase">
                {ORDER_STATUS_META[st].step} / {ORDER_STATUS_META[st].shortLabel}
              </p>
              <p className="mt-2 text-3xl font-bold tracking-[-0.02em] tabular-nums">
                {count}
              </p>
            </div>
          );
        })}
      </div>

      {/* Tabela da fila */}
      <div className="overflow-x-auto rounded-[24px] border border-border bg-surface p-2 text-ink">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-navy/10 text-[11px] font-semibold tracking-[0.1em] text-navy/60 uppercase">
              <th className="px-5 py-4">Cliente / Marca</th>
              <th className="px-5 py-4">Pacote</th>
              <th className="px-5 py-4">Status</th>
              <th className="px-5 py-4">SLA / Entrega</th>
              <th className="px-5 py-4">Revisões</th>
              <th className="px-5 py-4 text-right">Valor</th>
              <th className="px-5 py-4 text-right">Ação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/10">
            {allOrders.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-5 py-12 text-center text-xs font-semibold tracking-[0.1em] text-navy/55 uppercase"
                >
                  Nenhum pedido ativo na fila de produção.
                </td>
              </tr>
            ) : (
              allOrders.map((order) => {
                const profile = order.profiles as unknown as {
                  full_name: string;
                  email: string;
                  company_name: string | null;
                };
                const pkg = getPackageBySlug(order.package_slug);
                return (
                  <tr
                    key={order.id}
                    className={
                      order.is_fast_track
                        ? "bg-lime/20 hover:bg-lime/30"
                        : "hover:bg-surface-muted"
                    }
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-navy">
                          {profile.company_name || profile.full_name || profile.email}
                        </span>
                        {order.is_fast_track && <FastTrackBadge />}
                      </div>
                      <p className="mt-0.5 text-xs text-navy/65">
                        {profile.email}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-navy">
                        {pkg?.name ?? order.package_slug}
                      </p>
                      {order.current_phase && (
                        <p className="text-[11px] font-semibold text-denim uppercase">
                          Fase: {order.current_phase}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={order.status as OrderStatus} />
                    </td>
                    <td className="px-5 py-4 text-xs tabular-nums">
                      <p className="font-semibold text-navy">
                        {formatDatePtBr(order.due_date)}
                      </p>
                      <p className="text-navy/60">
                        {order.business_days_sla} dias úteis
                      </p>
                    </td>
                    <td className="px-5 py-4 text-xs font-semibold tabular-nums">
                      {order.revisions_used} / {order.revisions_included}
                    </td>
                    <td className="px-5 py-4 text-right text-xs font-bold tabular-nums">
                      {formatBrlFromCents(order.total_price_cents)}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link
                        href={`/admin/pedidos/${order.id}`}
                        className="inline-flex rounded-full bg-navy px-4 py-2 text-xs font-semibold text-white transition-all hover:scale-[1.02] hover:bg-denim"
                      >
                        Gerenciar
                      </Link>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
