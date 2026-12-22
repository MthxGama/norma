import { NextResponse } from "next/server";
import { z } from "zod";
import { addBusinessDays } from "@/lib/business-days";
import { EXTRA_REVISION_RATE } from "@/lib/catalog";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const revisionBodySchema = z.object({
  presentationId: z.string().uuid("Apresentação inválida."),
  feedbackText: z
    .string()
    .trim()
    .min(
      10,
      "Descreva os ajustes desejados de forma consolidada (mínimo de 10 caracteres).",
    ),
});

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const body: unknown = await request.json();
    const parsed = revisionBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dados de revisão inválidos." },
        { status: 400 },
      );
    }

    const { data: order } = await supabase
      .from("orders")
      .select(
        "id, client_id, status, base_price_cents, revisions_included, revisions_used, remaining_business_days",
      )
      .eq("id", id)
      .single();

    if (!order || order.client_id !== user.id) {
      return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
    }

    if (order.status !== "awaiting_review") {
      return NextResponse.json(
        { error: "Revisões só podem ser solicitadas quando o pedido está aguardando sua análise." },
        { status: 409 },
      );
    }

    // Regra #6: Limite de Revisões
    if (order.revisions_used >= order.revisions_included) {
      const extraPriceCents = Math.round(
        order.base_price_cents * EXTRA_REVISION_RATE,
      );
      return NextResponse.json(
        {
          error:
            "Você atingiu o limite de rodadas inclusas nesta etapa. Contrate uma Rodada Extra (+15% e +2 dias úteis) para enviar novos ajustes.",
          code: "REVISIONS_LIMIT_REACHED",
          extraPriceCents,
        },
        { status: 402 },
      );
    }

    const admin = createSupabaseAdminClient();
    const nextRoundNumber = order.revisions_used + 1;
    const isPaidExtra = nextRoundNumber > 2;

    const { error: revErr } = await admin.from("revisions").insert({
      order_id: order.id,
      presentation_id: parsed.data.presentationId,
      round_number: nextRoundNumber,
      feedback_text: parsed.data.feedbackText,
      is_paid_extra: isPaidExtra,
    });

    if (revErr) {
      throw new Error(`Erro ao registrar revisão: ${revErr.message}`);
    }

    // Recalcula due_date a partir de remaining_business_days (retomando SLA pausado)
    const remainingDays = Math.max(order.remaining_business_days ?? 2, 1);
    const recalculatedDueDate = addBusinessDays(new Date(), remainingDays);

    const { error: orderErr } = await admin
      .from("orders")
      .update({
        revisions_used: nextRoundNumber,
        due_date: recalculatedDueDate,
        status: "in_production",
      })
      .eq("id", order.id)
      .eq("status", "awaiting_review");

    if (orderErr) {
      throw new Error(`Erro ao retornar pedido para produção: ${orderErr.message}`);
    }

    return NextResponse.json({
      ok: true,
      revisionsUsed: nextRoundNumber,
      dueDate: recalculatedDueDate,
      orderStatus: "in_production",
    });
  } catch (err) {
    console.error("[POST /api/orders/[id]/revisions]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao enviar revisão." },
      { status: 500 },
    );
  }
}
