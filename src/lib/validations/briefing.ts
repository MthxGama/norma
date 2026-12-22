import { z } from "zod";
import type { PackageSlug } from "@/types/database";

/**
 * Regra GEMINI.md #3:
 * Toda referência visual exigida deve conter justificativa textual obrigatória
 * (mínimo de 25 caracteres por item).
 */
export const visualReferenceItemSchema = z
  .object({
    url: z.string().trim().url("Informe uma URL válida.").or(z.literal("")).optional(),
    storage_path: z.string().trim().optional(),
    justification: z
      .string()
      .trim()
      .min(
        25,
        "A justificativa da referência visual deve ter no mínimo 25 caracteres.",
      ),
  })
  .refine((item) => Boolean(item.url?.trim() || item.storage_path?.trim()), {
    message: "Informe uma URL ou envie um arquivo para cada referência visual.",
  });

export const baseBriefingSchema = z.object({
  brand_name: z.string().trim().min(1, "1.1: Informe o nome da marca ou empresa."),
  operation_summary: z
    .string()
    .trim()
    .min(
      100,
      "1.2: O resumo da operação deve conter no mínimo 100 caracteres.",
    ),
  digital_channels: z
    .array(z.string().trim().min(1))
    .optional()
    .default([]),
  decision_makers: z
    .string()
    .trim()
    .min(3, "1.4: Informe os decisores do projeto (Nome + Cargo)."),
  absolute_restrictions: z
    .string()
    .trim()
    .min(3, "1.5: Informe as restrições absolutas (ou escreva 'Nenhuma')."),
});

const perceptionSlidersSchema = z.object({
  classic_vs_contemporary: z.number().int().min(1).max(5),
  accessible_vs_exclusive: z.number().int().min(1).max(5),
  sober_vs_expressive: z.number().int().min(1).max(5),
  minimalist_vs_ornamental: z.number().int().min(1).max(5),
  rational_vs_human: z.number().int().min(1).max(5),
});

export const module2ASchema = z.object({
  ideal_client: z
    .string()
    .trim()
    .min(25, "2A.1: Descreva brevemente o público que a marca deseja atrair."),
  perception_sliders: perceptionSlidersSchema,
  brand_adjectives: z.tuple([
    z.string().trim().min(2, "Informe o 1º adjetivo."),
    z.string().trim().min(2, "Informe o 2º adjetivo."),
    z.string().trim().min(2, "Informe o 3º adjetivo."),
  ]),
  logo_structure_preference: z.enum([
    "Símbolo + Tipografia (mais versátil)",
    "Apenas Tipográfico (Logotype)",
    "Monograma / Emblema",
    "Aberto à recomendação estratégica do estúdio",
  ]),
  main_applications: z
    .array(z.string().min(1))
    .min(1, "2A.5: Selecione ao menos um ponto de aplicação."),
});

export const module2BSchema = z.object({
  ideal_client: z
    .string()
    .trim()
    .min(30, "2B.1: Descreva o cliente ideal com mais detalhes."),
  competitors: z
    .array(
      z.object({
        name: z.string().trim().min(1, "Informe o nome ou link do concorrente."),
        differential: z
          .string()
          .trim()
          .min(5, "Explique como você se diferencia deste concorrente."),
      }),
    )
    .length(3, "2B.2: Informe exatamente os 3 principais concorrentes diretos."),
  perception_sliders: perceptionSlidersSchema,
  brand_adjectives: z
    .tuple([
      z.string().trim().min(2, "Informe o 1º adjetivo."),
      z.string().trim().min(2, "Informe o 2º adjetivo."),
      z.string().trim().min(2, "Informe o 3º adjetivo."),
    ]),
  has_tagline: z.enum(["Sim", "Não"]),
  tagline_text: z.string().trim().optional().default(""),
  logo_structure_preference: z.enum([
    "Símbolo + Tipografia (mais versátil)",
    "Apenas Tipográfico (Logotype)",
    "Monograma / Emblema",
    "Aberto à recomendação estratégica do estúdio",
  ]),
  main_applications: z
    .array(z.string().min(1))
    .min(1, "2B.7: Selecione ao menos um ponto de aplicação."),
  redesign_context: z.string().trim().optional().default(""),
}).refine(
  (data) => data.has_tagline === "Não" || data.tagline_text.trim().length >= 2,
  {
    message: "2B.5: Informe a tagline ou assinatura desejada.",
    path: ["tagline_text"],
  },
);

export const module2CSchema = z.object({
  brand_story: z
    .string()
    .trim()
    .min(30, "2C.1: Conte a história e motivação da empresa."),
  vision_3_5_years: z
    .string()
    .trim()
    .min(20, "2C.2: Descreva a visão de 3 a 5 anos."),
  unique_value_proposition: z
    .string()
    .trim()
    .min(20, "2C.3: Descreva sua proposta de valor única."),
  pain_and_objections: z
    .string()
    .trim()
    .min(20, "2C.4: Descreva as dores e objeções do público."),
  personality_territories: z
    .array(z.string().min(1))
    .min(1, "2C.5: Escolha pelo menos 1 território de personalidade.")
    .max(2, "2C.5: Escolha no máximo 2 territórios de personalidade."),
  tone_sliders: z.object({
    formal_vs_informal: z.number().int().min(1).max(5),
    serious_vs_playful: z.number().int().min(1).max(5),
    technical_vs_didactic: z.number().int().min(1).max(5),
  }),
  desired_words: z.string().trim().optional().default(""),
  forbidden_words: z.string().trim().optional().default(""),
  competitors_analysis: z
    .array(
      z.object({
        name: z.string().trim().min(1, "Informe o concorrente."),
        visual_analysis: z
          .string()
          .trim()
          .min(10, "Aponte o padrão visual deste concorrente."),
      }),
    )
    .min(1, "2C.8: Cite ao menos 1 concorrente.")
    .max(4, "2C.8: Informe até 4 concorrentes."),
  perception_sliders: perceptionSlidersSchema,
  brand_architecture: z.enum([
    "Marca única",
    "Subprodutos sob a marca-mãe",
    "Marcas independentes",
  ]),
  brand_architecture_notes: z.string().trim().optional().default(""),
  photography_direction: z
    .array(z.string().min(1))
    .min(1, "2C.11: Selecione ao menos uma direção fotográfica/ilustração."),
  touchpoints: z
    .array(z.string().min(1))
    .min(1, "2C.12: Selecione os pontos de contato do ecossistema."),
});

export const briefingDraftPatchSchema = z.object({
  base_answers: z.record(z.string(), z.unknown()).optional(),
  module_answers: z.record(z.string(), z.unknown()).optional(),
  references_list: z.array(z.record(z.string(), z.unknown())).optional(),
});

export function getSubmitBriefingSchema(packageSlug: PackageSlug) {
  if (packageSlug === "identidade-base") {
    return z.object({
      base_answers: baseBriefingSchema,
      module_answers: module2ASchema,
      references_list: z
        .array(visualReferenceItemSchema)
        .min(3, "2A.6: Envie no mínimo 3 referências visuais comentadas.")
        .max(6, "2A.6: Envie no máximo 6 referências visuais."),
    });
  }

  if (packageSlug === "identidade-visual") {
    return z.object({
      base_answers: baseBriefingSchema,
      module_answers: module2BSchema,
      references_list: z
        .array(visualReferenceItemSchema)
        .min(3, "2B.9: Envie no mínimo 3 referências visuais comentadas.")
        .max(6, "2B.9: Envie no máximo 6 referências visuais."),
    });
  }

  return z.object({
    base_answers: baseBriefingSchema,
    module_answers: module2CSchema,
    references_list: z
      .array(visualReferenceItemSchema)
      .min(4, "2C.13: Envie no mínimo 4 referências visuais comentadas.")
      .max(8, "2C.13: Envie no máximo 8 referências visuais."),
  });
}
