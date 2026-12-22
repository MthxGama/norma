import { z } from "zod";

export const checkoutRequestSchema = z.object({
  packageSlug: z.enum([
    "identidade-base",
    "identidade-visual",
    "branding-completo",
  ]),
  addonSlugs: z
    .array(
      z.enum([
        "fast-track",
        "kit-papelaria",
        "kit-aplicacoes-digitais",
        "pitch-deck",
        "kit-embalagem-base",
      ]),
    )
    .default([]),
  paymentMethod: z.enum(["PIX", "CREDIT_CARD"]),
  customer: z.object({
    fullName: z.string().trim().min(3, "Informe seu nome completo."),
    email: z.string().trim().email("Informe um e-mail válido."),
    companyName: z.string().trim().min(2, "Informe o nome da empresa ou marca."),
    taxId: z
      .string()
      .trim()
      .transform((val) => val.replace(/\D/g, ""))
      .refine((digits) => digits.length === 11 || digits.length === 14, {
        message: "Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido.",
      }),
  }),
  termsAccepted: z.literal(true, {
    errorMap: () => ({
      message:
        "É obrigatório aceitar os Termos de Contratação e Escopo da Norma.",
    }),
  }),
});

export type CheckoutRequestInput = z.infer<typeof checkoutRequestSchema>;

export const postPurchaseAddonSchema = z.object({
  orderId: z.string().uuid(),
  addonType: z.enum(["extra-revision", "packaging-sku", "signage-kit"]),
  paymentMethod: z.enum(["PIX", "CREDIT_CARD"]).default("PIX"),
});
