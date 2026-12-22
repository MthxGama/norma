import { NextResponse } from "next/server";
import { addBusinessDays } from "@/lib/business-days";
import { sendEmail07FinalDelivery } from "@/lib/email/templates";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(_request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const { data: order } = await supabase
      .from("orders")
      .select(
        "id, client_id, package_slug, status, current_phase, remaining_business_days, business_days_sla",
      )
      .eq("id", id)
      .single();

    if (!order || order.client_id !== user.id) {
      return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
    }

    if (order.status !== "awaiting_review") {
      return NextResponse.json(
        { error: "O pedido não está aguardando aprovação." },
        { status: 409 },
      );
    }

    const admin = createSupabaseAdminClient();

    // Regra #7: Pacote 03 (Branding Completo) — aprovar 'strategy' transiciona para 'visual' e reseta revisões
    if (
      order.package_slug === "branding-completo" &&
      order.current_phase === "strategy"
    ) {
      const remaining = Math.max(
        order.remaining_business_days ?? Math.ceil(order.business_days_sla / 2),
        1,
      );
      const nextDueDate = addBusinessDays(new Date(), remaining);

      const { error: phaseErr } = await admin
        .from("orders")
        .update({
          current_phase: "visual",
          revisions_used: 0,
          revisions_included: 2,
          due_date: nextDueDate,
          status: "in_production",
        })
        .eq("id", order.id)
        .eq("status", "awaiting_review");

      if (phaseErr) {
        throw new Error(phaseErr.message);
      }

      return NextResponse.json({
        approved: true,
        transitionedToPhase: "visual",
        orderStatus: "in_production",
        dueDate: nextDueDate,
      });
    }

    // Aprovação final -> 'completed' e liberação de final-packages + E-mail 07
    const nowIso = new Date().toISOString();

    const { error: completeErr } = await admin
      .from("orders")
      .update({
        status: "completed",
        completed_at: nowIso,
      })
      .eq("id", order.id)
      .eq("status", "awaiting_review");

    if (completeErr) {
      throw new Error(completeErr.message);
    }

    await admin
      .from("final_deliverables")
      .update({ approved_at: nowIso })
      .eq("order_id", order.id);

    const { data: profile } = await admin
      .from("profiles")
      .select("email, company_name")
      .eq("id", order.client_id)
      .single();

    const appUrl = (
      process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
    ).replace(/\/$/, "");

    if (profile?.email) {
      await sendEmail07FinalDelivery({
        to: profile.email,
        companyName: profile.company_name ?? "sua marca",
        portalUrl: `${appUrl}/app/pedidos/${order.id}`,
      });
    }

    return NextResponse.json({
      approved: true,
      orderStatus: "completed",
    });
  } catch (err) {
    console.error("[POST /api/orders/[id]/approve]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao aprovar projeto." },
      { status: 500 },
    );
  }
}
