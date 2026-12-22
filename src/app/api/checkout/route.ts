import { NextResponse } from "next/server";
import { calculateOrderTotals, getPackageBySlug } from "@/lib/catalog";
import { createPaymentCharge } from "@/lib/payments/gateway";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { checkoutRequestSchema } from "@/lib/validations/checkout";

export async function POST(request: Request) {
  try {
    const rawBody: unknown = await request.json();
    const parsed = checkoutRequestSchema.safeParse(rawBody);

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        { error: firstIssue?.message ?? "Dados de checkout inválidos." },
        { status: 400 },
      );
    }

    const input = parsed.data;
    const pkg = getPackageBySlug(input.packageSlug);
    if (!pkg) {
      return NextResponse.json(
        { error: "Pacote selecionado não encontrado." },
        { status: 404 },
      );
    }

    // Recalcula preços e SLA exclusivamente no servidor
    const totals = calculateOrderTotals(pkg, input.addonSlugs);

    // Verifica limite semanal de 1 vaga prioritária (Fast-Track)
    if (
      totals.isFastTrack &&
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
    ) {
      const supabase = createSupabaseAdminClient();
      const now = new Date();
      const dayOfWeek = now.getUTCDay();
      const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
      const weekStart = new Date(
        Date.UTC(
          now.getUTCFullYear(),
          now.getUTCMonth(),
          now.getUTCDate() - diffToMonday,
        ),
      );

      const { count } = await supabase
        .from("orders")
        .select("id", { count: "exact", head: true })
        .eq("is_fast_track", true)
        .neq("status", "canceled")
        .gte("created_at", weekStart.toISOString());

      if ((count ?? 0) >= 1) {
        return NextResponse.json(
          {
            error:
              "A vaga semanal de Entrega Prioritária (Fast-Track) já foi preenchida. Desmarque a opção para continuar com o prazo padrão.",
          },
          { status: 409 },
        );
      }
    }

    const charge = await createPaymentCharge({
      paymentMethod: input.paymentMethod,
      amountCents: totals.totalPriceCents,
      description: `Norma — ${pkg.name}${totals.isFastTrack ? " (Fast-Track)" : ""}`,
      customer: input.customer,
      metadata: {
        kind: "initial_order",
        packageSlug: pkg.slug,
        addons: totals.selectedAddons,
        isFastTrack: totals.isFastTrack,
        basePriceCents: totals.basePriceCents,
        businessDaysSla: totals.businessDaysSla,
      },
    });

    return NextResponse.json(charge, { status: 201 });
  } catch (err) {
    console.error("[POST /api/checkout]", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Erro interno ao iniciar o pagamento.",
      },
      { status: 500 },
    );
  }
}
