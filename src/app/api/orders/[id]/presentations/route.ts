import { NextResponse } from "next/server";
import { z } from "zod";
import { countRemainingBusinessDays } from "@/lib/business-days";
import { sendEmail06PresentationPublished } from "@/lib/email/templates";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { OrderPhase } from "@/types/database";

const publishPresentationSchema = z.object({
  pdfStoragePath: z.string().min(3, "Envie o arquivo PDF da apresentação."),
  videoUrl: z
    .string()
    .trim()
    .url("Informe uma URL válida para o vídeo explicativo.")
    .or(z.literal(""))
    .optional(),
  notes: z.string().trim().optional(),
});

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/orders/[id]/presentations (Admin only)
 * Regra #5 (Pausa de SLA):
 * Salva remaining_business_days atuais, cria registro da apresentação,
 * muda orders.status para 'awaiting_review' e envia E-mail 06.
 */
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

    const body: unknown = await request.json();
    const parsed = publishPresentationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dados da apresentação inválidos." },
        { status: 400 },
      );
    }

    const admin = createSupabaseAdminClient();
    const { data: order } = await admin
      .from("orders")
      .select(
        "id, status, current_phase, due_date, remaining_business_days, profiles!inner(email, company_name)",
      )
      .eq("id", id)
      .single();

    if (!order) {
      return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
    }

    if (order.status !== "in_production") {
      return NextResponse.json(
        {
          error:
            "Apresentações só podem ser publicadas quando o pedido está em produção (in_production).",
        },
        { status: 409 },
      );
    }

    const stage: OrderPhase = (order.current_phase as OrderPhase | null) ?? "visual";

    const { count: existingCount } = await admin
      .from("presentations")
      .select("id", { count: "exact", head: true })
      .eq("order_id", order.id)
      .eq("stage", stage);

    const roundNumber = (existingCount ?? 0) + 1;

    const { data: presentation, error: presErr } = await admin
      .from("presentations")
      .insert({
        order_id: order.id,
        round_number: roundNumber,
        stage,
        pdf_storage_path: parsed.data.pdfStoragePath,
        video_url: parsed.data.videoUrl?.trim() || null,
        notes: parsed.data.notes?.trim() || null,
      })
      .select()
      .single();

    if (presErr) {
      throw new Error(`Erro ao salvar apresentação: ${presErr.message}`);
    }

    const remainingDays = order.due_date
      ? countRemainingBusinessDays(new Date(), order.due_date)
      : (order.remaining_business_days ?? 0);

    const { error: orderErr } = await admin
      .from("orders")
      .update({
        status: "awaiting_review",
        remaining_business_days: remainingDays,
      })
      .eq("id", order.id)
      .eq("status", "in_production");

    if (orderErr) {
      throw new Error(`Erro ao atualizar status do pedido: ${orderErr.message}`);
    }

    const clientProfile = order.profiles as unknown as {
      email: string;
      company_name: string | null;
    };
    const appUrl = (
      process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
    ).replace(/\/$/, "");

    await sendEmail06PresentationPublished({
      to: clientProfile.email,
      companyName: clientProfile.company_name ?? "sua marca",
      roundNumber,
      stageLabel: stage === "strategy" ? "ESTRATÉGIA" : "SISTEMA VISUAL",
      portalUrl: `${appUrl}/app/pedidos/${order.id}`,
    });

    return NextResponse.json(
      {
        ok: true,
        presentation,
        remainingBusinessDays: remainingDays,
        orderStatus: "awaiting_review",
      },
      { status: 201 },
    );
  } catch (err) {
    console.error("[POST /api/orders/[id]/presentations]", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Erro ao publicar apresentação.",
      },
      { status: 500 },
    );
  }
}
