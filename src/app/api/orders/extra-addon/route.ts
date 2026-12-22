import { NextResponse } from "next/server";
import { EXTRA_REVISION_BUSINESS_DAYS, EXTRA_REVISION_RATE } from "@/lib/catalog";
import { createPaymentCharge } from "@/lib/payments/gateway";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { postPurchaseAddonSchema } from "@/lib/validations/checkout";
import type { PackageSlug } from "@/types/database";

const POST_PURCHASE_FIXED_PRICES: Record<
  "packaging-sku" | "signage-kit",
  { name: string; priceCents: number }
> = {
  "packaging-sku": {
    name: "Aplicação em Embalagem ou Rótulo (por SKU)",
    priceCents: 65_000,
  },
  "signage-kit": {
    name: "Enxoval de Sinalização, Frota ou Uniforme",
    priceCents: 50_000,
  },
};

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const body: unknown = await request.json();
    const parsed = postPurchaseAddonSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados do adicional pós-contratação inválidos." },
        { status: 400 },
      );
    }

    const { orderId, addonType, paymentMethod } = parsed.data;

    const { data: order } = await supabase
      .from("orders")
      .select("id, client_id, package_slug, base_price_cents, business_days_sla")
      .eq("id", orderId)
      .single();

    if (!order || order.client_id !== user.id) {
      return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name, email, company_name, tax_id")
      .eq("id", user.id)
      .single();

    if (!profile) {
      return NextResponse.json({ error: "Perfil não encontrado." }, { status: 404 });
    }

    const isExtraRevision = addonType === "extra-revision";
    const amountCents = isExtraRevision
      ? Math.round(order.base_price_cents * EXTRA_REVISION_RATE)
      : POST_PURCHASE_FIXED_PRICES[addonType].priceCents;

    const description = isExtraRevision
      ? `Norma — Rodada Extra de Revisão (+${EXTRA_REVISION_BUSINESS_DAYS} dias úteis)`
      : `Norma — ${POST_PURCHASE_FIXED_PRICES[addonType].name}`;

    const charge = await createPaymentCharge({
      paymentMethod,
      amountCents,
      description,
      customer: {
        fullName: profile.full_name || profile.email,
        email: profile.email,
        companyName: profile.company_name ?? "Cliente Norma",
        taxId: profile.tax_id ?? "00000000000",
      },
      metadata: {
        kind: isExtraRevision ? "extra_revision" : "post_purchase_addon",
        packageSlug: order.package_slug as PackageSlug,
        addons: [],
        isFastTrack: false,
        basePriceCents: order.base_price_cents,
        businessDaysSla: order.business_days_sla,
        orderId: order.id,
        addonType,
      },
    });

    return NextResponse.json(charge, { status: 201 });
  } catch (err) {
    console.error("[POST /api/orders/extra-addon]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao gerar cobrança." },
      { status: 500 },
    );
  }
}
