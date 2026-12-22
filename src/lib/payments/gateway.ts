import "server-only";
import type { OrderAddonSnapshot, PackageSlug } from "@/types/database";

export interface CreateChargeInput {
  paymentMethod: "PIX" | "CREDIT_CARD";
  amountCents: number;
  description: string;
  customer: {
    fullName: string;
    email: string;
    companyName: string;
    taxId: string;
  };
  metadata: {
    kind: "initial_order" | "extra_revision" | "post_purchase_addon";
    packageSlug: PackageSlug;
    addons: OrderAddonSnapshot[];
    isFastTrack: boolean;
    basePriceCents: number;
    businessDaysSla: number;
    orderId?: string;
    addonType?: string;
  };
}

export interface CreateChargeResult {
  gatewayPaymentId: string;
  checkoutUrl: string;
  pixQrCodePayload?: string;
  simulated?: boolean;
}

/**
 * Cria cobrança via Asaas (gateway padrão no Brasil para Pix imediato + Cartão).
 * Em ambiente local sem ASAAS_API_KEY, retorna uma sessão simulada para facilitar testes.
 */
export async function createPaymentCharge(
  input: CreateChargeInput,
): Promise<CreateChargeResult> {
  const apiKey = process.env.ASAAS_API_KEY;
  const apiUrl = (
    process.env.ASAAS_API_URL ?? "https://sandbox.asaas.com/api/v3"
  ).replace(/\/$/, "");
  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
  ).replace(/\/$/, "");

  if (!apiKey) {
    const simulatedId = `sim_${crypto.randomUUID()}`;
    return {
      gatewayPaymentId: simulatedId,
      checkoutUrl: `${appUrl}/login?checkout=simulated&payment=${simulatedId}`,
      simulated: true,
    };
  }

  // 1. Buscar ou criar cliente no Asaas
  const customerRes = await fetch(`${apiUrl}/customers`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      access_token: apiKey,
    },
    body: JSON.stringify({
      name: input.customer.fullName,
      email: input.customer.email,
      cpfCnpj: input.customer.taxId,
      company: input.customer.companyName,
    }),
  });

  if (!customerRes.ok) {
    const detail = await customerRes.text();
    throw new Error(`Erro ao registrar cliente no gateway Asaas: ${detail}`);
  }

  const customerData = (await customerRes.json()) as { id: string };

  // 2. Criar cobrança Pix ou Cartão com referência estruturada para idempotência no webhook
  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + 1);
  const dueDateIso = dueDate.toISOString().slice(0, 10);

  const externalReference = Buffer.from(
    JSON.stringify({
      ...input.metadata,
      customer: input.customer,
    }),
  ).toString("base64url");

  const chargeRes = await fetch(`${apiUrl}/payments`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      access_token: apiKey,
    },
    body: JSON.stringify({
      customer: customerData.id,
      billingType: input.paymentMethod,
      value: Number((input.amountCents / 100).toFixed(2)),
      dueDate: dueDateIso,
      description: input.description,
      externalReference,
      callback: {
        successUrl: `${appUrl}/login?checkout=success`,
        autoRedirect: true,
      },
    }),
  });

  if (!chargeRes.ok) {
    const detail = await chargeRes.text();
    throw new Error(`Erro ao criar cobrança no gateway Asaas: ${detail}`);
  }

  const chargeData = (await chargeRes.json()) as {
    id: string;
    invoiceUrl?: string;
    bankSlipUrl?: string;
  };

  return {
    gatewayPaymentId: chargeData.id,
    checkoutUrl: chargeData.invoiceUrl ?? `${appUrl}/login?checkout=pending`,
  };
}
