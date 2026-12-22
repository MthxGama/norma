import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { addBusinessDays } from "@/lib/business-days";
import { EXTRA_REVISION_BUSINESS_DAYS, getPackageBySlug } from "@/lib/catalog";
import { sendEmail01PaymentConfirmed } from "@/lib/email/templates";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { OrderAddonSnapshot, PackageSlug } from "@/types/database";

const webhookMetadataSchema = z.object({
  kind: z.enum(["initial_order", "extra_revision", "post_purchase_addon"]),
  packageSlug: z.enum([
    "identidade-base",
    "identidade-visual",
    "branding-completo",
  ]),
  addons: z
    .array(
      z.object({
        slug: z.string(),
        name: z.string(),
        price_cents: z.number().int().nonnegative(),
        extra_business_days: z.number().int().nonnegative(),
      }),
    )
    .default([]),
  isFastTrack: z.boolean().default(false),
  basePriceCents: z.number().int().positive(),
  businessDaysSla: z.number().int().positive(),
  orderId: z.string().uuid().optional(),
  customer: z.object({
    fullName: z.string(),
    email: z.string().email(),
    companyName: z.string(),
    taxId: z.string(),
  }),
});

const asaasWebhookSchema = z.object({
  event: z.string(),
  payment: z.object({
    id: z.string().min(1),
    value: z.number().positive(),
    status: z.string().optional(),
    externalReference: z.string().optional(),
  }),
});

function verifyWebhookToken(received: string | null, expected: string | undefined) {
  if (!expected) return false;
  if (!received) return false;
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const token = request.headers.get("asaas-access-token");
  if (!verifyWebhookToken(token, process.env.ASAAS_WEBHOOK_TOKEN)) {
    return NextResponse.json({ error: "Unauthorized webhook" }, { status: 401 });
  }

  try {
    const body: unknown = await request.json();
    const parsed = asaasWebhookSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Payload de webhook inválido." },
        { status: 400 },
      );
    }

    const { event, payment } = parsed.data;
    const paidEvents = new Set(["PAYMENT_CONFIRMED", "PAYMENT_RECEIVED"]);
    if (!paidEvents.has(event)) {
      return NextResponse.json({ received: true, ignored: event });
    }

    if (!payment.externalReference) {
      return NextResponse.json(
        { error: "externalReference ausente no pagamento." },
        { status: 400 },
      );
    }

    const decoded = JSON.parse(
      Buffer.from(payment.externalReference, "base64url").toString("utf8"),
    ) as unknown;
    const metaParsed = webhookMetadataSchema.safeParse(decoded);
    if (!metaParsed.success) {
      return NextResponse.json(
        { error: "Metadados do pedido inválidos no externalReference." },
        { status: 400 },
      );
    }

    const meta = metaParsed.data;
    const supabase = createSupabaseAdminClient();

    // Fluxo B: Rodada Extra de Revisão paga pós-contratação (+1 rodada e +2 dias úteis)
    if (meta.kind === "extra_revision" && meta.orderId) {
      const idempotencyKey = `extra_rev:${payment.id}`;
      const { data: existingEvent } = await supabase
        .from("order_status_events")
        .select("id")
        .eq("idempotency_key", idempotencyKey)
        .maybeSingle();

      if (existingEvent) {
        return NextResponse.json({ received: true, idempotent: true });
      }

      const { data: order } = await supabase
        .from("orders")
        .select("id, status, revisions_included, remaining_business_days, due_date, total_price_cents")
        .eq("id", meta.orderId)
        .single();

      if (!order) {
        return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
      }

      const extraCents = Math.round(payment.value * 100);
      const nextRemaining =
        order.remaining_business_days !== null
          ? order.remaining_business_days + EXTRA_REVISION_BUSINESS_DAYS
          : EXTRA_REVISION_BUSINESS_DAYS;

      const nextDueDate = order.due_date
        ? addBusinessDays(new Date(`${order.due_date}T12:00:00Z`), EXTRA_REVISION_BUSINESS_DAYS)
        : null;

      await supabase
        .from("orders")
        .update({
          revisions_included: order.revisions_included + 1,
          remaining_business_days: nextRemaining,
          due_date: nextDueDate,
          total_price_cents: order.total_price_cents + extraCents,
        })
        .eq("id", order.id);

      await supabase.from("order_status_events").insert({
        order_id: order.id,
        from_status: order.status,
        to_status: order.status,
        source: "webhook_payment",
        idempotency_key: idempotencyKey,
        metadata: {
          gateway_payment_id: payment.id,
          extra_revision_added: true,
          extra_business_days: EXTRA_REVISION_BUSINESS_DAYS,
        },
      });

      return NextResponse.json({ received: true, extraRevisionUnlocked: true });
    }

    // Fluxo A: Compra inicial de pacote (idempotente via gateway_payment_id)
    const { data: existingOrder } = await supabase
      .from("orders")
      .select("id")
      .eq("gateway_payment_id", payment.id)
      .maybeSingle();

    if (existingOrder) {
      return NextResponse.json({
        received: true,
        idempotent: true,
        orderId: existingOrder.id,
      });
    }

    const normalizedEmail = meta.customer.email.trim().toLowerCase();

    // 1. Buscar ou criar usuário no Supabase Auth e atualizar profile
    let clientId: string;
    const { data: existingProfile } = await supabase
      .from("profiles")
      .select("id")
      .eq("email", normalizedEmail)
      .maybeSingle();

    if (existingProfile) {
      clientId = existingProfile.id;
    } else {
      const { data: createdAuth, error: authErr } =
        await supabase.auth.admin.createUser({
          email: normalizedEmail,
          email_confirm: true,
          user_metadata: { full_name: meta.customer.fullName },
        });

      if (authErr || !createdAuth.user) {
        throw new Error(
          `Erro ao criar usuário Auth no webhook: ${authErr?.message ?? "desconhecido"}`,
        );
      }
      clientId = createdAuth.user.id;
    }

    await supabase.from("profiles").upsert(
      {
        id: clientId,
        email: normalizedEmail,
        full_name: meta.customer.fullName,
        company_name: meta.customer.companyName,
        tax_id: meta.customer.taxId,
      },
      { onConflict: "id" },
    );

    // 2. Criar pedido em awaiting_briefing (e fase strategy para Pacote 03)
    const packageSlug = meta.packageSlug as PackageSlug;
    const totalPriceCents = Math.round(payment.value * 100);

    const { data: createdOrder, error: orderErr } = await supabase
      .from("orders")
      .insert({
        client_id: clientId,
        package_slug: packageSlug,
        addons: meta.addons as OrderAddonSnapshot[],
        is_fast_track: meta.isFastTrack,
        base_price_cents: meta.basePriceCents,
        total_price_cents: Math.max(totalPriceCents, meta.basePriceCents),
        business_days_sla: meta.businessDaysSla,
        status: "awaiting_briefing",
        current_phase: packageSlug === "branding-completo" ? "strategy" : null,
        revisions_included: 2,
        revisions_used: 0,
        gateway_payment_id: payment.id,
        terms_accepted_at: new Date().toISOString(),
      })
      .select("id")
      .single();

    if (orderErr || !createdOrder) {
      throw new Error(
        `Erro ao criar pedido no webhook: ${orderErr?.message ?? "desconhecido"}`,
      );
    }

    // 3. Criar briefing em draft vinculado ao pedido
    const { error: briefingErr } = await supabase.from("briefings").insert({
      order_id: createdOrder.id,
      status: "draft",
      base_answers: { brand_name: meta.customer.companyName },
      module_answers: {},
      references_list: [],
    });

    if (briefingErr) {
      throw new Error(`Erro ao criar briefing inicial: ${briefingErr.message}`);
    }

    // 4. Gerar Magic Link e enviar E-mail 01 (Pagamento Aprovado)
    const appUrl = (
      process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
    ).replace(/\/$/, "");
    let portalUrl = `${appUrl}/app/pedidos/${createdOrder.id}`;

    const { data: magicLinkData } = await supabase.auth.admin.generateLink({
      type: "magiclink",
      email: normalizedEmail,
      options: {
        redirectTo: `${appUrl}/auth/callback?next=/app/pedidos/${createdOrder.id}`,
      },
    });

    if (magicLinkData?.properties?.action_link) {
      portalUrl = magicLinkData.properties.action_link;
    }

    const pkg = getPackageBySlug(packageSlug);
    await sendEmail01PaymentConfirmed({
      to: normalizedEmail,
      packageName: pkg?.name ?? packageSlug,
      portalUrl,
    });

    return NextResponse.json(
      { received: true, orderId: createdOrder.id },
      { status: 201 },
    );
  } catch (err) {
    console.error("[POST /api/webhooks/payment]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro interno no webhook." },
      { status: 500 },
    );
  }
}
