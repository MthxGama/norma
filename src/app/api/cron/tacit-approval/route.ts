import { NextResponse } from "next/server";
import { addBusinessDays, countRemainingBusinessDays } from "@/lib/business-days";
import { sendEmail07FinalDelivery } from "@/lib/email/templates";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

function isAuthorizedCron(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

export async function GET(request: Request) {
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = createSupabaseAdminClient();
    const today = new Date();
    const todayIso = today.toISOString().slice(0, 10);

    const { data: waitingOrders, error } = await supabase
      .from("orders")
      .select(
        "id, package_slug, current_phase, review_started_at, remaining_business_days, business_days_sla, profiles!inner(email, company_name)",
      )
      .eq("status", "awaiting_review")
      .not("review_started_at", "is", null);

    if (error) {
      throw new Error(error.message);
    }

    const appUrl = (
      process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
    ).replace(/\/$/, "");

    let transitionedToVisual = 0;
    let completedCount = 0;

    for (const order of waitingOrders ?? []) {
      if (!order.review_started_at) continue;
      const elapsedBusinessDays = countRemainingBusinessDays(
        new Date(order.review_started_at),
        todayIso,
      );

      if (elapsedBusinessDays < 10) continue;

      const profile = order.profiles as unknown as {
        email: string;
        company_name: string | null;
      };

      // Regra #7: Branding Completo na fase 'strategy' avança para 'visual' e reseta revisões
      if (
        order.package_slug === "branding-completo" &&
        order.current_phase === "strategy"
      ) {
        const remaining = order.remaining_business_days ?? order.business_days_sla;
        const newDueDate = addBusinessDays(today, remaining);

        await supabase
          .from("orders")
          .update({
            current_phase: "visual",
            revisions_used: 0,
            status: "in_production",
            due_date: newDueDate,
          })
          .eq("id", order.id);

        transitionedToVisual += 1;
      } else {
        await supabase
          .from("orders")
          .update({
            status: "completed",
            completed_at: today.toISOString(),
          })
          .eq("id", order.id);

        await supabase
          .from("final_deliverables")
          .update({ approved_at: today.toISOString() })
          .eq("order_id", order.id);

        await sendEmail07FinalDelivery({
          to: profile.email,
          companyName: profile.company_name ?? "sua marca",
          portalUrl: `${appUrl}/app/pedidos/${order.id}`,
        });

        completedCount += 1;
      }
    }

    return NextResponse.json({
      ok: true,
      transitionedToVisual,
      completedCount,
    });
  } catch (err) {
    console.error("[GET /api/cron/tacit-approval]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao processar aprovação tácita." },
      { status: 500 },
    );
  }
}
