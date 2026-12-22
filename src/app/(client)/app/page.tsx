import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getPackageBySlug } from "@/lib/catalog";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  FastTrackBadge,
  formatBrlFromCents,
  formatDatePtBr,
  PrimaryCtaLink,
  SectionTag,
  StatusBadge,
} from "@/components/ui";
import type { OrderStatus } from "@/types/database";

export default async function ClientDashboardPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: orders } = await supabase
    .from("orders")
    .select("*")
    .eq("client_id", user!.id)
    .order("created_at", { ascending: false });

  return (
    <section className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <SectionTag>ÁREA DO CLIENTE</SectionTag>
          <h1 className="mt-2 text-[clamp(1.75rem,3vw,2.25rem)] leading-[1.15] font-bold tracking-[-0.025em] text-ink">
            Meus Pedidos
          </h1>
        </div>
        <PrimaryCtaLink href="/#pacotes">Contratar novo pacote</PrimaryCtaLink>
      </div>

      {!orders || orders.length === 0 ? (
        <div className="rounded-[24px] border border-border bg-surface p-10 text-center">
          <p className="font-mono text-xs font-medium tracking-[0.12em] text-muted uppercase">
            Nenhum pedido encontrado
          </p>
          <p className="mt-2 text-sm text-muted">
            Assim que seu pagamento for confirmado, seu pedido aparecerá aqui
            automaticamente.
          </p>
          <div className="mt-6 flex justify-center">
            <PrimaryCtaLink href="/#pacotes">
              Ver pacotes disponíveis
            </PrimaryCtaLink>
          </div>
        </div>
      ) : (
        <div className="grid gap-4">
          {orders.map((order) => {
            const pkg = getPackageBySlug(order.package_slug);
            return (
              <Link
                key={order.id}
                href={`/app/pedidos/${order.id}`}
                className="group flex flex-col justify-between gap-5 rounded-[24px] border border-border bg-surface p-6 transition-all duration-200 hover:border-ink/35 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={order.status as OrderStatus} />
                    {order.is_fast_track && <FastTrackBadge />}
                    {order.current_phase && (
                      <span className="rounded-full bg-surface-alt px-3 py-1 font-mono text-[11px] font-medium text-ink uppercase">
                        FASE:{" "}
                        {order.current_phase === "strategy"
                          ? "ESTRATÉGIA"
                          : "VISUAL"}
                      </span>
                    )}
                  </div>
                  <h2 className="mt-3 text-xl font-bold tracking-[-0.02em] text-ink">
                    {pkg?.name ?? order.package_slug}
                  </h2>
                  <p className="mt-1 font-mono text-xs text-muted tabular-nums">
                    Pedido #{order.id.slice(0, 8).toUpperCase()} •{" "}
                    {formatBrlFromCents(order.total_price_cents)} • SLA:{" "}
                    {order.business_days_sla} dias úteis
                    {order.due_date
                      ? ` • Previsão: ${formatDatePtBr(order.due_date)}`
                      : ""}
                  </p>
                </div>

                <span className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-xs font-semibold text-white transition-colors group-hover:bg-ink-soft">
                  <span>Abrir workspace</span>
                  <ArrowUpRight className="h-4 w-4 text-lime" strokeWidth={1.75} />
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
