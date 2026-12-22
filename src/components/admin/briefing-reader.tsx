import { ExternalLink, FileText } from "lucide-react";
import type { BriefingRow, PackageSlug } from "@/types/database";
import { SectionTag } from "@/components/ui";

interface BriefingReaderProps {
  briefing: BriefingRow;
  packageSlug: PackageSlug;
}

const PERCEPTION_LABELS: Record<string, [string, string]> = {
  classic_vs_contemporary: ["Clássico / Tradicional", "Contemporâneo / Disruptivo"],
  accessible_vs_exclusive: ["Acessível / Popular", "Exclusivo / Premium"],
  sober_vs_expressive: ["Sóbrio / Técnico", "Expressivo / Vibrante"],
  minimalist_vs_ornamental: ["Minimalista / Limpo", "Rico em detalhes / Ornamental"],
  rational_vs_human: ["Racional / Corporativo", "Acolhedor / Humano"],
};

const TONE_LABELS: Record<string, [string, string]> = {
  formal_vs_informal: ["Formal e institucional", "Informal e conversacional"],
  serious_vs_playful: ["Sério e direto", "Bem-humorado e leve"],
  technical_vs_didactic: ["Técnico e específico", "Didático e simples"],
};

function FieldBlock({
  label,
  value,
}: {
  label: string;
  value: string | null | undefined;
}) {
  if (!value || !value.trim()) return null;
  return (
    <div className="rounded-[16px] bg-surface-muted p-4">
      <p className="text-[11px] font-semibold tracking-[0.08em] text-denim uppercase">
        {label}
      </p>
      <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-navy">
        {value}
      </p>
    </div>
  );
}

function PillListBlock({
  label,
  items,
  accent = false,
}: {
  label: string;
  items: unknown;
  accent?: boolean;
}) {
  if (!Array.isArray(items) || items.length === 0) return null;
  const strings = items.map(String).filter(Boolean);
  if (strings.length === 0) return null;

  return (
    <div className="rounded-[16px] bg-surface-muted p-4">
      <p className="text-[11px] font-semibold tracking-[0.08em] text-denim uppercase">
        {label}
      </p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {strings.map((item) => (
          <span
            key={item}
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              accent ? "bg-lime text-navy" : "bg-white text-navy"
            }`}
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

function SliderGroup({
  title,
  values,
  labels,
}: {
  title: string;
  values: unknown;
  labels: Record<string, [string, string]>;
}) {
  if (!values || typeof values !== "object") return null;
  const record = values as Record<string, number>;
  const entries = Object.entries(labels).filter(
    ([key]) => typeof record[key] === "number",
  );
  if (entries.length === 0) return null;

  return (
    <div className="rounded-[16px] bg-surface-muted p-4">
      <p className="text-[11px] font-semibold tracking-[0.08em] text-denim uppercase">
        {title}
      </p>
      <div className="mt-3 space-y-3">
        {entries.map(([key, [left, right]]) => {
          const val = record[key];
          const percent = ((val - 1) / 4) * 100;
          return (
            <div key={key} className="rounded-[12px] bg-white p-3">
              <div className="flex items-center justify-between text-[11px] font-semibold text-navy/70">
                <span>1 — {left}</span>
                <span className="rounded-full bg-lime px-2 py-0.5 text-navy tabular-nums">
                  {val} / 5
                </span>
                <span>5 — {right}</span>
              </div>
              <div className="relative mt-2.5 h-2 rounded-full bg-surface-muted">
                <div
                  className="h-2 rounded-full bg-denim"
                  style={{ width: `${Math.max(percent, 8)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function BriefingReader({ briefing, packageSlug }: BriefingReaderProps) {
  const base = (briefing.base_answers ?? {}) as Record<string, unknown>;
  const mod = (briefing.module_answers ?? {}) as Record<string, unknown>;
  const channels = Array.isArray(base.digital_channels)
    ? (base.digital_channels as string[]).filter(Boolean)
    : [];

  const competitors2B = Array.isArray(mod.competitors)
    ? (mod.competitors as Array<{ name?: string; differential?: string }>)
    : [];

  const competitors2C = Array.isArray(mod.competitors_analysis)
    ? (mod.competitors_analysis as Array<{ name?: string; visual_analysis?: string }>)
    : [];

  return (
    <div className="space-y-8">
      {/* MÓDULO 1 — BASE */}
      <div className="space-y-3">
        <SectionTag>MÓDULO 01 / IDENTIFICAÇÃO E CONTEXTO GERAL</SectionTag>
        <div className="grid gap-3 md:grid-cols-2">
          <FieldBlock
            label="1.1. Nome da marca ou empresa"
            value={String(base.brand_name ?? "")}
          />
          <FieldBlock
            label="1.4. Decisores do projeto"
            value={String(base.decision_makers ?? "")}
          />
        </div>
        <FieldBlock
          label="1.2. Resumo da operação"
          value={String(base.operation_summary ?? "")}
        />
        <FieldBlock
          label="1.5. Restrições absolutas"
          value={String(base.absolute_restrictions ?? "")}
        />

        {channels.length > 0 && (
          <div className="rounded-[16px] bg-surface-muted p-4">
            <p className="text-[11px] font-semibold tracking-[0.08em] text-denim uppercase">
              1.3. Canais digitais atuais
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {channels.map((ch) => (
                <a
                  key={ch}
                  href={ch.startsWith("http") ? ch : `https://${ch}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-denim hover:bg-navy hover:text-white"
                >
                  {ch}
                  <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
                </a>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* MÓDULO 2A — IDENTIDADE VISUAL BASE */}
      {packageSlug === "identidade-base" && (
        <div className="space-y-3 border-t border-navy/10 pt-6">
          <SectionTag>MÓDULO 2A / IDENTIDADE VISUAL BASE</SectionTag>
          <FieldBlock
            label="2A.1. Público-alvo"
            value={String(mod.ideal_client ?? "")}
          />
          <SliderGroup
            title="2A.2. Escala de Percepção Visual"
            values={mod.perception_sliders}
            labels={PERCEPTION_LABELS}
          />
          <PillListBlock
            label="2A.3. 3 Adjetivos obrigatórios"
            items={mod.brand_adjectives}
            accent
          />
          <FieldBlock
            label="2A.4. Preferência estrutural do logotipo"
            value={String(mod.logo_structure_preference ?? "")}
          />
          <PillListBlock
            label="2A.5. Aplicações prioritárias"
            items={mod.main_applications}
          />
        </div>
      )}

      {/* MÓDULO 2B — IDENTIDADE VISUAL */}
      {packageSlug === "identidade-visual" && (
        <div className="space-y-3 border-t border-navy/10 pt-6">
          <SectionTag>MÓDULO 2B / IDENTIDADE VISUAL ESSENCIAL</SectionTag>
          <FieldBlock
            label="2B.1. Cliente ideal"
            value={String(mod.ideal_client ?? "")}
          />
          {competitors2B.length > 0 && (
            <div className="rounded-[16px] bg-surface-muted p-4">
              <p className="text-[11px] font-semibold tracking-[0.08em] text-denim uppercase">
                2B.2. Concorrentes diretos e diferenciais
              </p>
              <div className="mt-3 grid gap-3 md:grid-cols-3">
                {competitors2B.map((c, idx) => (
                  <div key={idx} className="rounded-[12px] bg-white p-3.5 text-xs">
                    <p className="font-bold text-navy">{c.name}</p>
                    <p className="mt-1 text-navy/75">{c.differential}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
          <SliderGroup
            title="2B.3. Escala de Percepção Visual"
            values={mod.perception_sliders}
            labels={PERCEPTION_LABELS}
          />
          <PillListBlock
            label="2B.4. 3 Adjetivos obrigatórios"
            items={mod.brand_adjectives}
            accent
          />
          <div className="grid gap-3 md:grid-cols-2">
            <FieldBlock
              label="2B.5. Tagline / Assinatura"
              value={
                mod.has_tagline === "Sim"
                  ? `Sim — ${String(mod.tagline_text ?? "")}`
                  : String(mod.has_tagline ?? "")
              }
            />
            <FieldBlock
              label="2B.6. Preferência estrutural do logotipo"
              value={String(mod.logo_structure_preference ?? "")}
            />
          </div>
          <PillListBlock
            label="2B.7. Aplicações nos próximos 12 meses"
            items={mod.main_applications}
          />
          <FieldBlock
            label="2B.8. Contexto de redesign"
            value={String(mod.redesign_context ?? "")}
          />
        </div>
      )}

      {/* MÓDULO 2C — BRANDING COMPLETO */}
      {packageSlug === "branding-completo" && (
        <div className="space-y-4 border-t border-navy/10 pt-6">
          <SectionTag>MÓDULO 2C / ESTRATÉGIA, IDENTIDADE VERBAL E VISUAL</SectionTag>

          <div className="grid gap-3 md:grid-cols-2">
            <FieldBlock
              label="2C.1. História e motivação"
              value={String(mod.brand_story ?? "")}
            />
            <FieldBlock
              label="2C.2. Visão de 3 a 5 anos"
              value={String(mod.vision_3_5_years ?? "")}
            />
            <FieldBlock
              label="2C.3. Proposta de valor única"
              value={String(mod.unique_value_proposition ?? "")}
            />
            <FieldBlock
              label="2C.4. Dores e objeções do público"
              value={String(mod.pain_and_objections ?? "")}
            />
          </div>

          <PillListBlock
            label="2C.5. Territórios de personalidade (máx. 2)"
            items={mod.personality_territories}
            accent
          />

          <div className="grid gap-4 lg:grid-cols-2">
            <SliderGroup
              title="2C.6. Tom de voz e linguagem"
              values={mod.tone_sliders}
              labels={TONE_LABELS}
            />
            <SliderGroup
              title="2C.9. Escala de Percepção Visual"
              values={mod.perception_sliders}
              labels={PERCEPTION_LABELS}
            />
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <FieldBlock
              label="2C.7. Vocabulário — Palavras desejadas"
              value={String(mod.desired_words ?? "")}
            />
            <FieldBlock
              label="2C.7. Vocabulário — Palavras proibidas"
              value={String(mod.forbidden_words ?? "")}
            />
          </div>

          {competitors2C.length > 0 && (
            <div className="rounded-[16px] bg-surface-muted p-4">
              <p className="text-[11px] font-semibold tracking-[0.08em] text-denim uppercase">
                2C.8. Concorrência e padrão visual do setor
              </p>
              <div className="mt-3 grid gap-3 md:grid-cols-3">
                {competitors2C.map((c, idx) => (
                  <div key={idx} className="rounded-[12px] bg-white p-3.5 text-xs">
                    <p className="font-bold text-navy">{c.name}</p>
                    <p className="mt-1.5 leading-relaxed text-navy/75">
                      {c.visual_analysis}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <FieldBlock
            label="2C.10. Arquitetura de marca"
            value={
              mod.brand_architecture_notes
                ? `${String(mod.brand_architecture ?? "")} — ${String(mod.brand_architecture_notes)}`
                : String(mod.brand_architecture ?? "")
            }
          />

          <div className="grid gap-3 md:grid-cols-2">
            <PillListBlock
              label="2C.11. Direção fotográfica e ilustração"
              items={mod.photography_direction}
            />
            <PillListBlock
              label="2C.12. Ecossistema de pontos de contato"
              items={mod.touchpoints}
            />
          </div>
        </div>
      )}

      {/* REFERÊNCIAS VISUAIS COMENTADAS */}
      <div className="space-y-3 border-t border-navy/10 pt-6">
        <SectionTag>
          REFERÊNCIAS VISUAIS COMENTADAS ({briefing.references_list.length})
        </SectionTag>

        {briefing.references_list.length === 0 ? (
          <p className="text-xs text-navy/60">
            Nenhuma referência adicionada ainda.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {briefing.references_list.map((ref, idx) => (
              <div
                key={idx}
                className="flex flex-col justify-between rounded-[16px] bg-surface-muted p-4 text-xs"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-lime px-2.5 py-0.5 text-[10px] font-semibold text-navy tabular-nums">
                      REF 0{idx + 1}
                    </span>
                    {ref.url && (
                      <a
                        href={ref.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-denim hover:underline"
                      >
                        Abrir link
                        <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
                      </a>
                    )}
                  </div>
                  {ref.url && (
                    <p className="mt-2 truncate font-mono text-[11px] text-navy/65">
                      {ref.url}
                    </p>
                  )}
                  {ref.storage_path && (
                    <p className="mt-2 inline-flex items-center gap-1 font-mono text-[11px] text-navy/70">
                      <FileText className="h-3 w-3" strokeWidth={1.75} />
                      {ref.storage_path}
                    </p>
                  )}
                  <p className="mt-2.5 text-sm leading-relaxed text-navy">
                    {ref.justification}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
