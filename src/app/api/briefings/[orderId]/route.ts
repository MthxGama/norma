import { NextResponse } from "next/server";
import { sendEmail03BriefingSubmitted } from "@/lib/email/templates";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  briefingDraftPatchSchema,
  getSubmitBriefingSchema,
} from "@/lib/validations/briefing";
import type { Json, PackageSlug } from "@/types/database";

interface RouteContext {
  params: Promise<{ orderId: string }>;
}

/**
 * PATCH /api/briefings/[orderId] — Auto-save de rascunho enquanto status = 'draft'
 */
export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const { orderId } = await params;
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const body: unknown = await request.json();
    const parsed = briefingDraftPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Payload de rascunho inválido." },
        { status: 400 },
      );
    }

    const { data: order } = await supabase
      .from("orders")
      .select("id, client_id")
      .eq("id", orderId)
      .single();

    if (!order || order.client_id !== user.id) {
      return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
    }

    const { data: briefing } = await supabase
      .from("briefings")
      .select("id, status")
      .eq("order_id", orderId)
      .single();

    if (!briefing) {
      return NextResponse.json({ error: "Briefing não encontrado." }, { status: 404 });
    }

    if (briefing.status === "submitted") {
      return NextResponse.json(
        { error: "Briefing já enviado é somente leitura." },
        { status: 409 },
      );
    }

    const updatePayload: {
      base_answers?: Record<string, Json>;
      module_answers?: Record<string, Json>;
      references_list?: Array<{ url?: string; storage_path?: string; justification: string }>;
    } = {};

    if (parsed.data.base_answers) {
      updatePayload.base_answers = parsed.data.base_answers as Record<string, Json>;
    }
    if (parsed.data.module_answers) {
      updatePayload.module_answers = parsed.data.module_answers as Record<string, Json>;
    }
    if (parsed.data.references_list) {
      updatePayload.references_list = parsed.data.references_list as Array<{
        url?: string;
        storage_path?: string;
        justification: string;
      }>;
    }

    const { error: updateErr } = await supabase
      .from("briefings")
      .update(updatePayload)
      .eq("id", briefing.id)
      .eq("status", "draft");

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    return NextResponse.json({ saved: true, savedAt: new Date().toISOString() });
  } catch (err) {
    console.error("[PATCH /api/briefings/[orderId]]", err);
    return NextResponse.json(
      { error: "Erro interno ao salvar rascunho." },
      { status: 500 },
    );
  }
}

/**
 * POST /api/briefings/[orderId] — Submissão definitiva do briefing
 * Valida com Zod (incluindo mín. 25 caracteres por referência visual),
 * trava briefing como 'submitted', avança pedido para 'ready_to_schedule' e envia E-mail 03.
 */
export async function POST(request: Request, { params }: RouteContext) {
  try {
    const { orderId } = await params;
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const { data: order } = await supabase
      .from("orders")
      .select("id, client_id, package_slug, status, business_days_sla")
      .eq("id", orderId)
      .single();

    if (!order || order.client_id !== user.id) {
      return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
    }

    if (order.status !== "awaiting_briefing") {
      return NextResponse.json(
        { error: "Este pedido já concluiu a etapa de briefing." },
        { status: 409 },
      );
    }

    const body: unknown = await request.json();
    const schema = getSubmitBriefingSchema(order.package_slug as PackageSlug);
    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        {
          error: firstIssue?.message ?? "Preencha todos os campos obrigatórios.",
          issues: parsed.error.issues.map((i) => ({
            path: i.path.join("."),
            message: i.message,
          })),
        },
        { status: 400 },
      );
    }

    const admin = createSupabaseAdminClient();
    const nowIso = new Date().toISOString();

    const { error: briefingErr } = await admin
      .from("briefings")
      .update({
        base_answers: parsed.data.base_answers as unknown as Record<string, Json>,
        module_answers: parsed.data.module_answers as unknown as Record<string, Json>,
        references_list: parsed.data.references_list,
        status: "submitted",
        submitted_at: nowIso,
      })
      .eq("order_id", order.id)
      .eq("status", "draft");

    if (briefingErr) {
      throw new Error(`Erro ao enviar briefing: ${briefingErr.message}`);
    }

    const { error: orderErr } = await admin
      .from("orders")
      .update({ status: "ready_to_schedule" })
      .eq("id", order.id)
      .eq("status", "awaiting_briefing");

    if (orderErr) {
      throw new Error(`Erro ao atualizar status do pedido: ${orderErr.message}`);
    }

    // Atualiza o nome da marca no perfil caso o cliente tenha refinado no briefing
    await admin
      .from("profiles")
      .update({ company_name: parsed.data.base_answers.brand_name })
      .eq("id", user.id);

    const appUrl = (
      process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
    ).replace(/\/$/, "");

    if (user.email) {
      await sendEmail03BriefingSubmitted({
        to: user.email,
        companyName: parsed.data.base_answers.brand_name,
        businessDaysSla: order.business_days_sla,
        portalUrl: `${appUrl}/app/pedidos/${order.id}`,
      });
    }

    return NextResponse.json({
      submitted: true,
      orderStatus: "ready_to_schedule",
    });
  } catch (err) {
    console.error("[POST /api/briefings/[orderId]]", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Erro ao enviar o briefing.",
      },
      { status: 500 },
    );
  }
}
