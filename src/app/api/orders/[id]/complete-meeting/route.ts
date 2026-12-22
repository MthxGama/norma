import { NextResponse } from "next/server";
import { formatDatePtBr } from "@/components/ui";
import { addBusinessDays } from "@/lib/business-days";
import { sendEmail05ProductionStarted } from "@/lib/email/templates";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/orders/[id]/complete-meeting (Admin only)
 * Regra #4 (Marco Zero do Prazo):
 * Marca a reunião como 'completed', calcula due_date = addBusinessDays(today, business_days_sla),
 * avança o pedido para 'in_production' e envia o E-mail 05.
 */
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

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "admin") {
      return NextResponse.json(
        { error: "Acesso restrito ao estúdio." },
        { status: 403 },
      );
    }

    const admin = createSupabaseAdminClient();
    const { data: order } = await admin
      .from("orders")
      .select(
        "id, status, business_days_sla, client_id, profiles!inner(email, company_name)",
      )
      .eq("id", id)
      .single();

    if (!order) {
      return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
    }

    if (order.status !== "meeting_scheduled") {
      return NextResponse.json(
        {
          error:
            "A reunião só pode ser concluída quando o pedido está no status meeting_scheduled.",
        },
        { status: 409 },
      );
    }

    const now = new Date();
    const dueDate = addBusinessDays(now, order.business_days_sla);

    await admin
      .from("meetings")
      .update({
        status: "completed",
        completed_at: now.toISOString(),
      })
      .eq("order_id", order.id)
      .eq("status", "scheduled");

    const { error: orderErr } = await admin
      .from("orders")
      .update({
        status: "in_production",
        due_date: dueDate,
        remaining_business_days: order.business_days_sla,
      })
      .eq("id", order.id)
      .eq("status", "meeting_scheduled");

    if (orderErr) {
      throw new Error(orderErr.message);
    }

    const clientProfile = order.profiles as unknown as {
      email: string;
      company_name: string | null;
    };
    const appUrl = (
      process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
    ).replace(/\/$/, "");

    await sendEmail05ProductionStarted({
      to: clientProfile.email,
      companyName: clientProfile.company_name ?? "sua marca",
      dueDateFormatted: formatDatePtBr(dueDate),
      businessDaysSla: order.business_days_sla,
      portalUrl: `${appUrl}/app/pedidos/${order.id}`,
    });

    return NextResponse.json({
      ok: true,
      orderStatus: "in_production",
      dueDate,
    });
  } catch (err) {
    console.error("[POST /api/orders/[id]/complete-meeting]", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Erro ao concluir reunião e iniciar produção.",
      },
      { status: 500 },
    );
  }
}
