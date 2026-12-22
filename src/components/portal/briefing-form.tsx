"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Upload, CheckCircle2, Lock } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { BriefingRow, PackageSlug } from "@/types/database";
import { SectionTag } from "@/components/ui";

interface BriefingFormProps {
  orderId: string;
  packageSlug: PackageSlug;
  initialBriefing: BriefingRow;
}

interface VisualRef {
  url: string;
  storage_path?: string;
  justification: string;
}

const PERCEPTION_SLIDERS = [
  { key: "classic_vs_contemporary", left: "Clássico / Tradicional", right: "Contemporâneo / Disruptivo" },
  { key: "accessible_vs_exclusive", left: "Acessível / Popular", right: "Exclusivo / Premium" },
  { key: "sober_vs_expressive", left: "Sóbrio / Técnico", right: "Expressivo / Vibrante" },
  { key: "minimalist_vs_ornamental", left: "Minimalista / Limpo", right: "Rico em detalhes / Ornamental" },
  { key: "rational_vs_human", left: "Racional / Corporativo", right: "Acolhedor / Humano" },
] as const;

const TONE_SLIDERS = [
  { key: "formal_vs_informal", left: "Formal e institucional", right: "Informal e conversacional" },
  { key: "serious_vs_playful", left: "Sério e direto", right: "Bem-humorado e leve" },
  { key: "technical_vs_didactic", left: "Técnico e específico", right: "Didático e simples" },
] as const;

const PERSONALITY_OPTIONS = [
  "O Especialista / Sábio",
  "O Criador",
  "O Cuidador",
  "O Explorador",
  "O Governante",
  "O Rebelde",
  "O Cara Comum",
] as const;

export function BriefingForm({
  orderId,
  packageSlug,
  initialBriefing,
}: BriefingFormProps) {
  const router = useRouter();
  const isReadOnly = initialBriefing.status === "submitted";

  const minRefs = packageSlug === "branding-completo" ? 4 : 3;
  const maxRefs = packageSlug === "branding-completo" ? 8 : 6;

  // Base Module 1 state
  const initBase = (initialBriefing.base_answers ?? {}) as Record<string, unknown>;
  const [brandName, setBrandName] = useState(String(initBase.brand_name ?? ""));
  const [operationSummary, setOperationSummary] = useState(
    String(initBase.operation_summary ?? ""),
  );
  const [digitalChannels, setDigitalChannels] = useState<string[]>(
    Array.isArray(initBase.digital_channels) && initBase.digital_channels.length > 0
      ? (initBase.digital_channels as string[])
      : [""],
  );
  const [decisionMakers, setDecisionMakers] = useState(
    String(initBase.decision_makers ?? ""),
  );
  const [absoluteRestrictions, setAbsoluteRestrictions] = useState(
    String(initBase.absolute_restrictions ?? ""),
  );

  // Module-specific state (2A, 2B, or 2C)
  const initMod = (initialBriefing.module_answers ?? {}) as Record<string, unknown>;
  const [moduleAnswers, setModuleAnswers] = useState<Record<string, unknown>>(() => {
    const defaultPerception = {
      classic_vs_contemporary: 3,
      accessible_vs_exclusive: 3,
      sober_vs_expressive: 3,
      minimalist_vs_ornamental: 3,
      rational_vs_human: 3,
    };

    if (packageSlug === "identidade-base") {
      return {
        ideal_client: "",
        perception_sliders: defaultPerception,
        brand_adjectives: ["", "", ""],
        logo_structure_preference: "Símbolo + Tipografia (mais versátil)",
        main_applications: [],
        ...initMod,
      };
    }

    if (packageSlug === "identidade-visual") {
      return {
        ideal_client: "",
        competitors: [
          { name: "", differential: "" },
          { name: "", differential: "" },
          { name: "", differential: "" },
        ],
        perception_sliders: defaultPerception,
        brand_adjectives: ["", "", ""],
        has_tagline: "Não",
        tagline_text: "",
        logo_structure_preference: "Símbolo + Tipografia (mais versátil)",
        main_applications: [],
        redesign_context: "",
        ...initMod,
      };
    }

    return {
      brand_story: "",
      vision_3_5_years: "",
      unique_value_proposition: "",
      pain_and_objections: "",
      personality_territories: [],
      tone_sliders: {
        formal_vs_informal: 3,
        serious_vs_playful: 3,
        technical_vs_didactic: 3,
      },
      desired_words: "",
      forbidden_words: "",
      competitors_analysis: [{ name: "", visual_analysis: "" }],
      perception_sliders: defaultPerception,
      brand_architecture: "Marca única",
      brand_architecture_notes: "",
      photography_direction: [],
      touchpoints: [],
      ...initMod,
    };
  });

  // Visual references state
  const [references, setReferences] = useState<VisualRef[]>(() => {
    if (
      Array.isArray(initialBriefing.references_list) &&
      initialBriefing.references_list.length >= minRefs
    ) {
      return initialBriefing.references_list.map((r) => ({
        url: r.url ?? "",
        storage_path: r.storage_path,
        justification: r.justification ?? "",
      }));
    }
    return Array.from({ length: minRefs }, () => ({
      url: "",
      justification: "",
    }));
  });

  const [saveStatus, setSaveStatus] = useState<string>(
    isReadOnly ? "Enviado (somente leitura)" : "Rascunho pronto",
  );
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const isFirstRender = useRef(true);

  function buildPayload() {
    return {
      base_answers: {
        brand_name: brandName,
        operation_summary: operationSummary,
        digital_channels: digitalChannels.map((c) => c.trim()).filter(Boolean),
        decision_makers: decisionMakers,
        absolute_restrictions: absoluteRestrictions,
      },
      module_answers: moduleAnswers,
      references_list: references.map((ref) => ({
        ...(ref.url.trim() ? { url: ref.url.trim() } : {}),
        ...(ref.storage_path ? { storage_path: ref.storage_path } : {}),
        justification: ref.justification,
      })),
    };
  }

  // Auto-save debounced (1.5s) enquanto status = 'draft'
  useEffect(() => {
    if (isReadOnly) return;
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const timer = setTimeout(async () => {
      setSaveStatus("Salvando rascunho...");
      try {
        const res = await fetch(`/api/briefings/${orderId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(buildPayload()),
        });
        if (res.ok) {
          const now = new Intl.DateTimeFormat("pt-BR", {
            hour: "2-digit",
            minute: "2-digit",
            timeZone: "America/Sao_Paulo",
          }).format(new Date());
          setSaveStatus(`Rascunho salvo às ${now}`);
        } else {
          setSaveStatus("Falha ao salvar rascunho");
        }
      } catch {
        setSaveStatus("Sem conexão para auto-save");
      }
    }, 1500);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    brandName,
    operationSummary,
    digitalChannels,
    decisionMakers,
    absoluteRestrictions,
    moduleAnswers,
    references,
    isReadOnly,
  ]);

  async function handleFileUpload(
    files: FileList | null,
    folder: string,
    onUploaded: (paths: string[]) => void,
  ) {
    if (!files || files.length === 0 || isReadOnly) return;
    setUploadingKey(folder);
    setErrorMsg(null);
    try {
      const supabase = createSupabaseBrowserClient();
      const uploadedPaths: string[] = [];

      for (const file of Array.from(files)) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const path = `${orderId}/${folder}/${Date.now()}-${safeName}`;
        const { error } = await supabase.storage
          .from("briefing-uploads")
          .upload(path, file, { upsert: true });

        if (error) {
          throw new Error(`Falha no upload de ${file.name}: ${error.message}`);
        }
        uploadedPaths.push(path);
      }

      onUploaded(uploadedPaths);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao enviar arquivo.");
    } finally {
      setUploadingKey(null);
    }
  }

  function toggleMultiSelect(field: string, option: string, maxItems?: number) {
    if (isReadOnly) return;
    setModuleAnswers((prev) => {
      const current = Array.isArray(prev[field]) ? (prev[field] as string[]) : [];
      if (current.includes(option)) {
        return { ...prev, [field]: current.filter((i) => i !== option) };
      }
      if (maxItems && current.length >= maxItems) {
        return prev;
      }
      return { ...prev, [field]: [...current, option] };
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isReadOnly) return;
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch(`/api/briefings/${orderId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload()),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Verifique os campos obrigatórios do briefing.");
        return;
      }

      router.refresh();
    } catch {
      setErrorMsg("Erro ao enviar briefing. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 text-navy">
      {/* Barra de status / auto-save */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-full border border-border bg-surface px-6 py-3 text-xs font-semibold">
        <span className="flex items-center gap-2 text-navy">
          {isReadOnly ? (
            <>
              <Lock className="h-3.5 w-3.5 text-denim" strokeWidth={1.75} />
              BRIEFING ENVIADO — SOMENTE LEITURA
            </>
          ) : (
            <>
              <CheckCircle2 className="h-4 w-4 text-denim" strokeWidth={1.75} />
              {saveStatus}
            </>
          )}
        </span>
        <span className="rounded-full bg-lime px-3 py-0.5 text-[11px] text-navy uppercase">
          Módulo Base + {packageSlug}
        </span>
      </div>

      {/* MÓDULO 1: IDENTIFICAÇÃO E CONTEXTO GERAL */}
      <section className="rounded-[24px] border border-border bg-surface p-7 sm:p-8">
        <SectionTag>MÓDULO 01 / IDENTIFICAÇÃO E CONTEXTO GERAL</SectionTag>
        <div className="mt-6 space-y-6">
          <div>
            <label className="block font-mono text-xs text-ink uppercase">
              1.1. Nome da marca ou empresa *
            </label>
            <p className="mt-1 text-xs text-ink-muted">
              Exatamente como deve ser grafado nos materiais.
            </p>
            <input
              type="text"
              required
              disabled={isReadOnly}
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              className="mt-2 w-full border border-hairline bg-surface-muted rounded-[14px] px-3.5 py-2.5 text-sm outline-none focus:border-ink disabled:opacity-70"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block font-mono text-xs text-ink uppercase">
                1.2. Resumo da operação *
              </label>
              <span
                className={`font-mono text-[11px] ${
                  operationSummary.trim().length >= 100
                    ? "text-ink-muted"
                    : "text-denim"
                }`}
              >
                {operationSummary.trim().length} / 100 mín.
              </span>
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              O que a empresa vende, para quem vende e qual problema principal resolve?
            </p>
            <textarea
              required
              rows={4}
              disabled={isReadOnly}
              value={operationSummary}
              onChange={(e) => setOperationSummary(e.target.value)}
              className="mt-2 w-full border border-hairline bg-surface-muted rounded-[14px] px-3.5 py-2.5 text-sm outline-none focus:border-ink disabled:opacity-70"
            />
          </div>

          <div>
            <label className="block font-mono text-xs text-ink uppercase">
              1.3. Canais digitais atuais (opcional)
            </label>
            <p className="mt-1 text-xs text-ink-muted">
              Site, Instagram, LinkedIn ou portfólio atual.
            </p>
            <div className="mt-2 space-y-2">
              {digitalChannels.map((ch, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={ch}
                    placeholder="https://instagram.com/suamarca"
                    onChange={(e) => {
                      const next = [...digitalChannels];
                      next[idx] = e.target.value;
                      setDigitalChannels(next);
                    }}
                    className="w-full border border-hairline bg-surface-muted rounded-[14px] px-3.5 py-2 text-sm outline-none focus:border-ink disabled:opacity-70"
                  />
                  {!isReadOnly && digitalChannels.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDigitalChannels(digitalChannels.filter((_, i) => i !== idx))
                      }
                      className="border border-hairline px-3 text-ink-muted hover:border-ink hover:text-ink"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
              {!isReadOnly && (
                <button
                  type="button"
                  onClick={() => setDigitalChannels([...digitalChannels, ""])}
                  className="inline-flex items-center gap-1.5 font-mono text-xs text-ink uppercase underline underline-offset-4 hover:text-denim"
                >
                  <Plus className="h-3.5 w-3.5" /> Adicionar canal
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="block font-mono text-xs text-ink uppercase">
              1.4. Decisores do projeto *
            </label>
            <p className="mt-1 text-xs text-ink-muted">
              Quem participará da reunião de alinhamento e quem tem a palavra final na aprovação? (Nome + Cargo)
            </p>
            <input
              type="text"
              required
              disabled={isReadOnly}
              value={decisionMakers}
              onChange={(e) => setDecisionMakers(e.target.value)}
              placeholder="Ex.: Ana Costa (Sócia-Diretora)"
              className="mt-2 w-full border border-hairline bg-surface-muted rounded-[14px] px-3.5 py-2.5 text-sm outline-none focus:border-ink disabled:opacity-70"
            />
          </div>

          <div>
            <label className="block font-mono text-xs text-ink uppercase">
              1.5. Restrições absolutas *
            </label>
            <p className="mt-1 text-xs text-ink-muted">
              Existe alguma cor, símbolo, fonte, estilo visual ou clichê do setor que você não quer de forma alguma?
            </p>
            <textarea
              required
              rows={3}
              disabled={isReadOnly}
              value={absoluteRestrictions}
              onChange={(e) => setAbsoluteRestrictions(e.target.value)}
              className="mt-2 w-full border border-hairline bg-surface-muted rounded-[14px] px-3.5 py-2.5 text-sm outline-none focus:border-ink disabled:opacity-70"
            />
          </div>
        </div>
      </section>

      {/* MÓDULO 2A — IDENTIDADE VISUAL BASE */}
      {packageSlug === "identidade-base" && (
        <section className="rounded-[24px] border border-border bg-surface p-7 sm:p-8">
          <SectionTag>MÓDULO 2A / IDENTIDADE VISUAL BASE</SectionTag>
          <div className="mt-6 space-y-6">
            <div>
              <label className="block font-mono text-xs text-ink uppercase">
                2A.1. Quem é o público que sua marca deseja atrair? *
              </label>
              <textarea
                rows={3}
                disabled={isReadOnly}
                value={String(moduleAnswers.ideal_client ?? "")}
                onChange={(e) =>
                  setModuleAnswers({
                    ...moduleAnswers,
                    ideal_client: e.target.value,
                  })
                }
                placeholder="Descreva perfil, poder de compra e o que esse cliente valoriza..."
                className="mt-2 w-full border border-hairline bg-surface-muted rounded-[14px] px-3.5 py-2.5 text-sm outline-none focus:border-ink disabled:opacity-70"
              />
            </div>

            <div>
              <label className="block font-mono text-xs text-ink uppercase">
                2A.2. Escala de Percepção Visual (1 a 5) *
              </label>
              <div className="mt-3 space-y-4">
                {PERCEPTION_SLIDERS.map((slider) => {
                  const sliders = (moduleAnswers.perception_sliders ??
                    {}) as Record<string, number>;
                  const val = sliders[slider.key] ?? 3;
                  return (
                    <div
                      key={slider.key}
                      className="border border-hairline bg-surface-muted rounded-[14px] p-3.5"
                    >
                      <div className="flex justify-between font-mono text-[11px] text-ink-muted">
                        <span>1 — {slider.left}</span>
                        <span className="font-semibold text-denim">{val}</span>
                        <span>5 — {slider.right}</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        step={1}
                        disabled={isReadOnly}
                        value={val}
                        onChange={(e) =>
                          setModuleAnswers({
                            ...moduleAnswers,
                            perception_sliders: {
                              ...sliders,
                              [slider.key]: Number(e.target.value),
                            },
                          })
                        }
                        className="mt-2 w-full accent-denim"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block font-mono text-xs text-ink uppercase">
                2A.3. 3 adjetivos obrigatórios da marca *
              </label>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {[0, 1, 2].map((idx) => {
                  const adjs = (moduleAnswers.brand_adjectives as string[]) ?? [
                    "",
                    "",
                    "",
                  ];
                  return (
                    <input
                      key={idx}
                      type="text"
                      disabled={isReadOnly}
                      placeholder={`Adjetivo ${idx + 1}`}
                      value={adjs[idx] ?? ""}
                      onChange={(e) => {
                        const next = [...adjs];
                        next[idx] = e.target.value;
                        setModuleAnswers({
                          ...moduleAnswers,
                          brand_adjectives: next,
                        });
                      }}
                      className="border border-hairline bg-surface-muted rounded-[14px] px-3 py-2 text-sm outline-none focus:border-ink disabled:opacity-70"
                    />
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block font-mono text-xs text-ink uppercase">
                2A.4. Preferência estrutural do logotipo *
              </label>
              <div className="mt-2 space-y-2">
                {[
                  "Símbolo + Tipografia (mais versátil)",
                  "Apenas Tipográfico (Logotype)",
                  "Monograma / Emblema",
                  "Aberto à recomendação estratégica do estúdio",
                ].map((opt) => (
                  <label key={opt} className="flex items-center gap-2.5 text-sm">
                    <input
                      type="radio"
                      name="base_logo_structure"
                      disabled={isReadOnly}
                      checked={moduleAnswers.logo_structure_preference === opt}
                      onChange={() =>
                        setModuleAnswers({
                          ...moduleAnswers,
                          logo_structure_preference: opt,
                        })
                      }
                      className="accent-denim"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-mono text-xs text-ink uppercase">
                2A.5. Onde a marca será aplicada primeiro? *
              </label>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {[
                  "Site e plataformas digitais",
                  "Avatares e perfis digitais",
                  "Papelaria e propostas comerciais",
                  "Embalagens e rótulos",
                  "Fachada e sinalização física",
                  "Uniformes e brindes",
                ].map((opt) => (
                  <label
                    key={opt}
                    className="flex cursor-pointer items-center gap-2.5 border border-hairline bg-surface-muted rounded-[14px] p-3 text-xs"
                  >
                    <input
                      type="checkbox"
                      disabled={isReadOnly}
                      checked={(
                        (moduleAnswers.main_applications as string[]) ?? []
                      ).includes(opt)}
                      onChange={() => toggleMultiSelect("main_applications", opt)}
                      className="accent-denim"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* MÓDULO 2B — IDENTIDADE VISUAL ESSENCIAL */}
      {packageSlug === "identidade-visual" && (
        <section className="rounded-[24px] border border-border bg-surface p-7 sm:p-8">
          <SectionTag>MÓDULO 2B / IDENTIDADE VISUAL ESSENCIAL</SectionTag>
          <div className="mt-6 space-y-6">
            <div>
              <label className="block font-mono text-xs text-ink uppercase">
                2B.1. Quem é o seu cliente ideal? *
              </label>
              <textarea
                rows={3}
                disabled={isReadOnly}
                value={String(moduleAnswers.ideal_client ?? "")}
                onChange={(e) =>
                  setModuleAnswers({ ...moduleAnswers, ideal_client: e.target.value })
                }
                className="mt-2 w-full border border-hairline bg-surface-muted rounded-[14px] px-3.5 py-2.5 text-sm outline-none focus:border-ink disabled:opacity-70"
              />
            </div>

            <div>
              <label className="block font-mono text-xs text-ink uppercase">
                2B.2. 3 principais concorrentes diretos e diferenciais *
              </label>
              <div className="mt-2 space-y-3">
                {(
                  (moduleAnswers.competitors as Array<{
                    name: string;
                    differential: string;
                  }>) ?? []
                ).map((comp, idx) => (
                  <div key={idx} className="grid gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      disabled={isReadOnly}
                      placeholder={`Concorrente ${idx + 1} (Nome ou Link)`}
                      value={comp.name}
                      onChange={(e) => {
                        const list = [
                          ...((moduleAnswers.competitors as Array<{
                            name: string;
                            differential: string;
                          }>) ?? []),
                        ];
                        list[idx] = { ...list[idx], name: e.target.value };
                        setModuleAnswers({ ...moduleAnswers, competitors: list });
                      }}
                      className="border border-hairline bg-surface-muted rounded-[14px] px-3 py-2 text-sm outline-none focus:border-ink disabled:opacity-70"
                    />
                    <input
                      type="text"
                      disabled={isReadOnly}
                      placeholder="Como sua empresa se diferencia dele?"
                      value={comp.differential}
                      onChange={(e) => {
                        const list = [
                          ...((moduleAnswers.competitors as Array<{
                            name: string;
                            differential: string;
                          }>) ?? []),
                        ];
                        list[idx] = { ...list[idx], differential: e.target.value };
                        setModuleAnswers({ ...moduleAnswers, competitors: list });
                      }}
                      className="border border-hairline bg-surface-muted rounded-[14px] px-3 py-2 text-sm outline-none focus:border-ink disabled:opacity-70"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-mono text-xs text-ink uppercase">
                2B.3. Escala de Percepção Visual (1 a 5) *
              </label>
              <div className="mt-3 space-y-4">
                {PERCEPTION_SLIDERS.map((slider) => {
                  const sliders = (moduleAnswers.perception_sliders ?? {}) as Record<
                    string,
                    number
                  >;
                  const val = sliders[slider.key] ?? 3;
                  return (
                    <div
                      key={slider.key}
                      className="border border-hairline bg-surface-muted rounded-[14px] p-3.5"
                    >
                      <div className="flex justify-between font-mono text-[11px] text-ink-muted">
                        <span>1 — {slider.left}</span>
                        <span className="font-semibold text-denim">{val}</span>
                        <span>5 — {slider.right}</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        step={1}
                        disabled={isReadOnly}
                        value={val}
                        onChange={(e) =>
                          setModuleAnswers({
                            ...moduleAnswers,
                            perception_sliders: {
                              ...sliders,
                              [slider.key]: Number(e.target.value),
                            },
                          })
                        }
                        className="mt-2 w-full accent-denim"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block font-mono text-xs text-ink uppercase">
                2B.4. 3 adjetivos obrigatórios da marca *
              </label>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {[0, 1, 2].map((idx) => {
                  const adjs = (moduleAnswers.brand_adjectives as string[]) ?? [
                    "",
                    "",
                    "",
                  ];
                  return (
                    <input
                      key={idx}
                      type="text"
                      disabled={isReadOnly}
                      placeholder={`Adjetivo ${idx + 1}`}
                      value={adjs[idx] ?? ""}
                      onChange={(e) => {
                        const next = [...adjs];
                        next[idx] = e.target.value;
                        setModuleAnswers({ ...moduleAnswers, brand_adjectives: next });
                      }}
                      className="border border-hairline bg-surface-muted rounded-[14px] px-3 py-2 text-sm outline-none focus:border-ink disabled:opacity-70"
                    />
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block font-mono text-xs text-ink uppercase">
                  2B.5. Prever tagline / assinatura? *
                </label>
                <div className="mt-2 flex gap-4 text-sm">
                  {["Sim", "Não"].map((opt) => (
                    <label key={opt} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="has_tagline"
                        disabled={isReadOnly}
                        checked={moduleAnswers.has_tagline === opt}
                        onChange={() =>
                          setModuleAnswers({ ...moduleAnswers, has_tagline: opt })
                        }
                        className="accent-denim"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>
              {moduleAnswers.has_tagline === "Sim" && (
                <div>
                  <label className="block font-mono text-xs text-ink uppercase">
                    Qual tagline? *
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={String(moduleAnswers.tagline_text ?? "")}
                    onChange={(e) =>
                      setModuleAnswers({
                        ...moduleAnswers,
                        tagline_text: e.target.value,
                      })
                    }
                    className="mt-2 w-full border border-hairline bg-surface-muted rounded-[14px] px-3 py-2 text-sm outline-none focus:border-ink disabled:opacity-70"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block font-mono text-xs text-ink uppercase">
                2B.6. Preferência estrutural do logotipo *
              </label>
              <div className="mt-2 space-y-2">
                {[
                  "Símbolo + Tipografia (mais versátil)",
                  "Apenas Tipográfico (Logotype)",
                  "Monograma / Emblema",
                  "Aberto à recomendação estratégica do estúdio",
                ].map((opt) => (
                  <label key={opt} className="flex items-center gap-2.5 text-sm">
                    <input
                      type="radio"
                      name="logo_structure_preference"
                      disabled={isReadOnly}
                      checked={moduleAnswers.logo_structure_preference === opt}
                      onChange={() =>
                        setModuleAnswers({
                          ...moduleAnswers,
                          logo_structure_preference: opt,
                        })
                      }
                      className="accent-denim"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-mono text-xs text-ink uppercase">
                2B.7. Principais aplicações nos próximos 12 meses *
              </label>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {[
                  "Redes sociais e avatar digital",
                  "Site e plataformas digitais",
                  "Embalagens e rótulos",
                  "Fachada e sinalização física",
                  "Uniformes e frota",
                  "Papelaria e propostas comerciais",
                ].map((opt) => (
                  <label
                    key={opt}
                    className="flex cursor-pointer items-center gap-2.5 border border-hairline bg-surface-muted rounded-[14px] p-3 text-xs"
                  >
                    <input
                      type="checkbox"
                      disabled={isReadOnly}
                      checked={(
                        (moduleAnswers.main_applications as string[]) ?? []
                      ).includes(opt)}
                      onChange={() => toggleMultiSelect("main_applications", opt)}
                      className="accent-denim"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-mono text-xs text-ink uppercase">
                2B.8. Contexto de redesign (opcional)
              </label>
              <textarea
                rows={3}
                disabled={isReadOnly}
                value={String(moduleAnswers.redesign_context ?? "")}
                onChange={(e) =>
                  setModuleAnswers({
                    ...moduleAnswers,
                    redesign_context: e.target.value,
                  })
                }
                placeholder="Se já tem um logo atual, o que não funciona e o que precisa ser preservado?"
                className="mt-2 w-full border border-hairline bg-surface-muted rounded-[14px] px-3.5 py-2.5 text-sm outline-none focus:border-ink disabled:opacity-70"
              />
            </div>
          </div>
        </section>
      )}

      {/* MÓDULO 2C — BRANDING COMPLETO */}
      {packageSlug === "branding-completo" && (
        <section className="rounded-[24px] border border-border bg-surface p-7 sm:p-8">
          <SectionTag>MÓDULO 2C / BRANDING COMPLETO (ESTRATÉGIA + VISUAL)</SectionTag>
          <div className="mt-6 space-y-6">
            <div>
              <label className="block font-mono text-xs text-ink uppercase">
                2C.1. História e motivação *
              </label>
              <textarea
                rows={3}
                disabled={isReadOnly}
                value={String(moduleAnswers.brand_story ?? "")}
                onChange={(e) =>
                  setModuleAnswers({ ...moduleAnswers, brand_story: e.target.value })
                }
                className="mt-2 w-full border border-hairline bg-surface-muted rounded-[14px] px-3.5 py-2.5 text-sm outline-none focus:border-ink disabled:opacity-70"
              />
            </div>

            <div>
              <label className="block font-mono text-xs text-ink uppercase">
                2C.2. Visão de 3 a 5 anos *
              </label>
              <textarea
                rows={3}
                disabled={isReadOnly}
                value={String(moduleAnswers.vision_3_5_years ?? "")}
                onChange={(e) =>
                  setModuleAnswers({
                    ...moduleAnswers,
                    vision_3_5_years: e.target.value,
                  })
                }
                className="mt-2 w-full border border-hairline bg-surface-muted rounded-[14px] px-3.5 py-2.5 text-sm outline-none focus:border-ink disabled:opacity-70"
              />
            </div>

            <div>
              <label className="block font-mono text-xs text-ink uppercase">
                2C.3. Proposta de valor única *
              </label>
              <textarea
                rows={3}
                disabled={isReadOnly}
                value={String(moduleAnswers.unique_value_proposition ?? "")}
                onChange={(e) =>
                  setModuleAnswers({
                    ...moduleAnswers,
                    unique_value_proposition: e.target.value,
                  })
                }
                className="mt-2 w-full border border-hairline bg-surface-muted rounded-[14px] px-3.5 py-2.5 text-sm outline-none focus:border-ink disabled:opacity-70"
              />
            </div>

            <div>
              <label className="block font-mono text-xs text-ink uppercase">
                2C.4. Mapa de dores e objeções do público *
              </label>
              <textarea
                rows={3}
                disabled={isReadOnly}
                value={String(moduleAnswers.pain_and_objections ?? "")}
                onChange={(e) =>
                  setModuleAnswers({
                    ...moduleAnswers,
                    pain_and_objections: e.target.value,
                  })
                }
                className="mt-2 w-full border border-hairline bg-surface-muted rounded-[14px] px-3.5 py-2.5 text-sm outline-none focus:border-ink disabled:opacity-70"
              />
            </div>

            <div>
              <label className="block font-mono text-xs text-ink uppercase">
                2C.5. Território de personalidade (escolha até 2) *
              </label>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {PERSONALITY_OPTIONS.map((opt) => (
                  <label
                    key={opt}
                    className="flex cursor-pointer items-center gap-2.5 border border-hairline bg-surface-muted rounded-[14px] p-3 text-xs"
                  >
                    <input
                      type="checkbox"
                      disabled={isReadOnly}
                      checked={(
                        (moduleAnswers.personality_territories as string[]) ?? []
                      ).includes(opt)}
                      onChange={() =>
                        toggleMultiSelect("personality_territories", opt, 2)
                      }
                      className="accent-denim"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-mono text-xs text-ink uppercase">
                2C.6. Tom de voz e linguagem (1 a 5) *
              </label>
              <div className="mt-2 space-y-3">
                {TONE_SLIDERS.map((slider) => {
                  const sliders = (moduleAnswers.tone_sliders ?? {}) as Record<
                    string,
                    number
                  >;
                  const val = sliders[slider.key] ?? 3;
                  return (
                    <div
                      key={slider.key}
                      className="border border-hairline bg-surface-muted rounded-[14px] p-3.5"
                    >
                      <div className="flex justify-between font-mono text-[11px] text-ink-muted">
                        <span>1 — {slider.left}</span>
                        <span className="font-semibold text-denim">{val}</span>
                        <span>5 — {slider.right}</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        disabled={isReadOnly}
                        value={val}
                        onChange={(e) =>
                          setModuleAnswers({
                            ...moduleAnswers,
                            tone_sliders: {
                              ...sliders,
                              [slider.key]: Number(e.target.value),
                            },
                          })
                        }
                        className="mt-2 w-full accent-denim"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block font-mono text-xs text-ink uppercase">
                  2C.7. Palavras desejadas (opcional)
                </label>
                <input
                  type="text"
                  disabled={isReadOnly}
                  value={String(moduleAnswers.desired_words ?? "")}
                  onChange={(e) =>
                    setModuleAnswers({
                      ...moduleAnswers,
                      desired_words: e.target.value,
                    })
                  }
                  className="mt-2 w-full border border-hairline bg-surface-muted rounded-[14px] px-3 py-2 text-sm outline-none focus:border-ink disabled:opacity-70"
                />
              </div>
              <div>
                <label className="block font-mono text-xs text-ink uppercase">
                  2C.7. Palavras proibidas (opcional)
                </label>
                <input
                  type="text"
                  disabled={isReadOnly}
                  value={String(moduleAnswers.forbidden_words ?? "")}
                  onChange={(e) =>
                    setModuleAnswers({
                      ...moduleAnswers,
                      forbidden_words: e.target.value,
                    })
                  }
                  className="mt-2 w-full border border-hairline bg-surface-muted rounded-[14px] px-3 py-2 text-sm outline-none focus:border-ink disabled:opacity-70"
                />
              </div>
            </div>

            <div>
              <label className="block font-mono text-xs text-ink uppercase">
                2C.8. Concorrência direta e indireta (até 4) *
              </label>
              <div className="mt-2 space-y-2">
                {(
                  (moduleAnswers.competitors_analysis as Array<{
                    name: string;
                    visual_analysis: string;
                  }>) ?? []
                ).map((item, idx) => (
                  <div key={idx} className="grid gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      disabled={isReadOnly}
                      placeholder={`Concorrente ${idx + 1}`}
                      value={item.name}
                      onChange={(e) => {
                        const list = [
                          ...((moduleAnswers.competitors_analysis as Array<{
                            name: string;
                            visual_analysis: string;
                          }>) ?? []),
                        ];
                        list[idx] = { ...list[idx], name: e.target.value };
                        setModuleAnswers({
                          ...moduleAnswers,
                          competitors_analysis: list,
                        });
                      }}
                      className="border border-hairline bg-surface-muted rounded-[14px] px-3 py-2 text-sm outline-none focus:border-ink"
                    />
                    <input
                      type="text"
                      disabled={isReadOnly}
                      placeholder="Padrão visual dominante"
                      value={item.visual_analysis}
                      onChange={(e) => {
                        const list = [
                          ...((moduleAnswers.competitors_analysis as Array<{
                            name: string;
                            visual_analysis: string;
                          }>) ?? []),
                        ];
                        list[idx] = {
                          ...list[idx],
                          visual_analysis: e.target.value,
                        };
                        setModuleAnswers({
                          ...moduleAnswers,
                          competitors_analysis: list,
                        });
                      }}
                      className="border border-hairline bg-surface-muted rounded-[14px] px-3 py-2 text-sm outline-none focus:border-ink"
                    />
                  </div>
                ))}
                {!isReadOnly &&
                  ((moduleAnswers.competitors_analysis as unknown[])?.length ?? 0) <
                    4 && (
                    <button
                      type="button"
                      onClick={() =>
                        setModuleAnswers({
                          ...moduleAnswers,
                          competitors_analysis: [
                            ...((moduleAnswers.competitors_analysis as Array<{
                              name: string;
                              visual_analysis: string;
                            }>) ?? []),
                            { name: "", visual_analysis: "" },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 font-mono text-xs uppercase underline underline-offset-4 hover:text-denim"
                    >
                      <Plus className="h-3.5 w-3.5" /> Adicionar concorrente
                    </button>
                  )}
              </div>
            </div>

            <div>
              <label className="block font-mono text-xs text-ink uppercase">
                2C.9. Escala de Percepção Visual (1 a 5) *
              </label>
              <div className="mt-3 space-y-3">
                {PERCEPTION_SLIDERS.map((slider) => {
                  const sliders = (moduleAnswers.perception_sliders ?? {}) as Record<
                    string,
                    number
                  >;
                  const val = sliders[slider.key] ?? 3;
                  return (
                    <div
                      key={slider.key}
                      className="border border-hairline bg-surface-muted rounded-[14px] p-3.5"
                    >
                      <div className="flex justify-between font-mono text-[11px] text-ink-muted">
                        <span>1 — {slider.left}</span>
                        <span className="font-semibold text-denim">{val}</span>
                        <span>5 — {slider.right}</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        disabled={isReadOnly}
                        value={val}
                        onChange={(e) =>
                          setModuleAnswers({
                            ...moduleAnswers,
                            perception_sliders: {
                              ...sliders,
                              [slider.key]: Number(e.target.value),
                            },
                          })
                        }
                        className="mt-2 w-full accent-denim"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block font-mono text-xs text-ink uppercase">
                2C.10. Arquitetura de marca *
              </label>
              <div className="mt-2 space-y-2">
                {[
                  "Marca única",
                  "Subprodutos sob a marca-mãe",
                  "Marcas independentes",
                ].map((opt) => (
                  <label key={opt} className="flex items-center gap-2.5 text-sm">
                    <input
                      type="radio"
                      name="brand_architecture"
                      disabled={isReadOnly}
                      checked={moduleAnswers.brand_architecture === opt}
                      onChange={() =>
                        setModuleAnswers({ ...moduleAnswers, brand_architecture: opt })
                      }
                      className="accent-denim"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
              {moduleAnswers.brand_architecture !== "Marca única" && (
                <textarea
                  rows={2}
                  disabled={isReadOnly}
                  placeholder="Detalhe os subprodutos ou marcas independentes..."
                  value={String(moduleAnswers.brand_architecture_notes ?? "")}
                  onChange={(e) =>
                    setModuleAnswers({
                      ...moduleAnswers,
                      brand_architecture_notes: e.target.value,
                    })
                  }
                  className="mt-2 w-full border border-hairline bg-surface-muted rounded-[14px] px-3 py-2 text-sm outline-none focus:border-ink"
                />
              )}
            </div>

            <div>
              <label className="block font-mono text-xs text-ink uppercase">
                2C.11. Direção fotográfica e ilustração *
              </label>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {[
                  "Fotografia documental e espontânea",
                  "Estúdio limpo com iluminação controlada",
                  "Ilustrações autorais ou ícones customizados",
                  "Grafismos geométricos e tipografia forte",
                  "Aberto à proposta do estúdio",
                ].map((opt) => (
                  <label
                    key={opt}
                    className="flex cursor-pointer items-center gap-2.5 border border-hairline bg-surface-muted rounded-[14px] p-3 text-xs"
                  >
                    <input
                      type="checkbox"
                      disabled={isReadOnly}
                      checked={(
                        (moduleAnswers.photography_direction as string[]) ?? []
                      ).includes(opt)}
                      onChange={() =>
                        toggleMultiSelect("photography_direction", opt)
                      }
                      className="accent-denim"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-mono text-xs text-ink uppercase">
                2C.12. Ecossistema completo de pontos de contato *
              </label>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {[
                  "Identidade Digital (Site/Redes)",
                  "Papelaria Corporativa",
                  "Apresentação Comercial (Pitch Deck)",
                  "Embalagens / Rótulos",
                  "Ambientação / PDV / Sinalização",
                  "Uniformes / Brindes",
                ].map((opt) => (
                  <label
                    key={opt}
                    className="flex cursor-pointer items-center gap-2.5 border border-hairline bg-surface-muted rounded-[14px] p-3 text-xs"
                  >
                    <input
                      type="checkbox"
                      disabled={isReadOnly}
                      checked={(
                        (moduleAnswers.touchpoints as string[]) ?? []
                      ).includes(opt)}
                      onChange={() => toggleMultiSelect("touchpoints", opt)}
                      className="accent-denim"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* REFERÊNCIAS VISUAIS COM JUSTIFICATIVA OBRIGATÓRIA (MÍN. 25 CHARS) */}
      <section className="rounded-[24px] border border-border bg-surface p-7 sm:p-8">
        <SectionTag>
          REFERÊNCIAS VISUAIS COMENTADAS (MÍN. {minRefs} / MÁX. {maxRefs})
        </SectionTag>
        <p className="mt-2 text-xs leading-relaxed text-ink-muted">
          Para cada referência (URL ou imagem), explique objetivamente o que chama
          sua atenção e por que faz sentido para o negócio (mínimo obrigatório de 25
          caracteres por item).
        </p>

        <div className="mt-6 space-y-4">
          {references.map((ref, idx) => {
            const len = ref.justification.trim().length;
            return (
              <div key={idx} className="border border-hairline bg-surface-muted rounded-[14px] p-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-medium uppercase">
                    Referência 0{idx + 1}
                  </span>
                  {!isReadOnly && references.length > minRefs && (
                    <button
                      type="button"
                      onClick={() =>
                        setReferences(references.filter((_, i) => i !== idx))
                      }
                      className="text-ink-muted hover:text-denim"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-8">
                    <input
                      type="url"
                      disabled={isReadOnly}
                      placeholder="https://pinterest.com/... ou link do projeto"
                      value={ref.url}
                      onChange={(e) => {
                        const next = [...references];
                        next[idx] = { ...next[idx], url: e.target.value };
                        setReferences(next);
                      }}
                      className="w-full border border-hairline bg-surface px-3 py-2 text-sm outline-none focus:border-ink disabled:opacity-70"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    {!isReadOnly && (
                      <label className="flex h-full cursor-pointer items-center justify-center gap-2 border border-hairline bg-surface px-3 py-2 font-mono text-[11px] uppercase hover:border-ink">
                        <Upload className="h-3.5 w-3.5" />
                        {uploadingKey === `references-${idx}`
                          ? "Enviando..."
                          : ref.storage_path
                            ? "Imagem anexada"
                            : "Ou enviar imagem"}
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,.webp,.pdf"
                          className="hidden"
                          onChange={(e) =>
                            handleFileUpload(
                              e.target.files,
                              `references-${idx}`,
                              (paths) => {
                                const next = [...references];
                                next[idx] = {
                                  ...next[idx],
                                  storage_path: paths[0],
                                };
                                setReferences(next);
                              },
                            )
                          }
                        />
                      </label>
                    )}
                  </div>
                </div>

                <div className="mt-3">
                  <div className="flex justify-between font-mono text-[11px]">
                    <span className="text-ink-muted">Justificativa *</span>
                    <span className={len >= 25 ? "text-ink-muted" : "text-denim"}>
                      {len} / 25 mín.
                    </span>
                  </div>
                  <textarea
                    rows={2}
                    disabled={isReadOnly}
                    placeholder="Explique exatamente o que funciona nesta referência (tipografia, grid, paleta, atmosfera...)"
                    value={ref.justification}
                    onChange={(e) => {
                      const next = [...references];
                      next[idx] = { ...next[idx], justification: e.target.value };
                      setReferences(next);
                    }}
                    className="mt-1 w-full border border-hairline bg-surface px-3 py-2 text-sm outline-none focus:border-ink disabled:opacity-70"
                  />
                </div>
              </div>
            );
          })}

          {!isReadOnly && references.length < maxRefs && (
            <button
              type="button"
              onClick={() =>
                setReferences([...references, { url: "", justification: "" }])
              }
              className="inline-flex items-center gap-1.5 font-mono text-xs uppercase underline underline-offset-4 hover:text-denim"
            >
              <Plus className="h-3.5 w-3.5" /> Adicionar referência visual
            </button>
          )}
        </div>
      </section>

      {errorMsg && (
        <div className="rounded-[16px] bg-white p-4 text-xs font-semibold text-navy">
          {errorMsg}
        </div>
      )}

      {!isReadOnly && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-[24px] border border-border bg-surface p-7 sm:flex-row sm:items-center">
          <p className="text-xs leading-relaxed text-navy/75">
            Ao enviar, o briefing passa a ser somente leitura e a agenda da reunião de
            alinhamento é destravada imediatamente.
          </p>
          <button
            type="submit"
            disabled={submitting}
            className="shrink-0 rounded-full bg-lime px-7 py-3.5 text-xs font-semibold text-navy transition-all hover:scale-[1.02] hover:bg-accent-hover disabled:opacity-50"
          >
            {submitting ? "Validando e enviando..." : "Enviar briefing e destravar agenda"}
          </button>
        </div>
      )}
    </form>
  );
}
