import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SectionTag } from "@/components/ui";
import { NormaLogo } from "@/components/ui/norma-logo";

export const metadata: Metadata = {
  title: "Termos de Contratação e Escopo",
};

const CLAUSES = [
  {
    code: "01",
    title: "Escopo Fechado e Exclusões",
    body: "A contratação realizada pelo site da Norma cobre exclusivamente os entregáveis descritos no pacote selecionado (Identidade Visual Base, Identidade Visual Essencial ou Branding & Identidade Completa) e eventuais adicionais selecionados no checkout. Não fazem parte do escopo: criação de nome (naming), pesquisa ou registro de marca no INPI, pacotes ou gestão de redes sociais, redação de legendas ou calendário editorial, produção fotográfica, programação de sites, impressão física e aquisição de licenças pagas de fontes ou bancos de imagem.",
  },
  {
    code: "02",
    title: "Início do Prazo (Marco Zero do SLA)",
    body: "O prazo de entrega em dias úteis nunca começa no pagamento. A contagem inicia exclusivamente no primeiro dia útil subsequente à realização da reunião de alinhamento (conduzida somente após o envio completo do briefing na Área do Cliente). Sábados, domingos e feriados nacionais brasileiros não são contabilizados. Durante o período em que o pedido aguarda análise ou retorno do cliente (status Aguardando Análise), a contagem de dias úteis permanece pausada.",
  },
  {
    code: "03",
    title: "Política de Revisões",
    body: "Estão inclusas até 2 rodadas consolidadas de ajuste por etapa dentro da direção conceitual apresentada (no Branding Completo, até 2 rodadas na etapa de Estratégia/Identidade Verbal e até 2 rodadas na etapa de Sistema Visual). Ajustes alteram proporção, cor, tipografia ou refinamento dentro do conceito apresentado; mudança de briefing ou solicitação de novo conceito exige novo orçamento. Ao atingir o limite incluso, cada rodada extra custa 15% do valor base do pacote e acrescenta +2 dias úteis ao prazo final.",
  },
  {
    code: "04",
    title: "Reagendamento e No-Show",
    body: "O reagendamento da reunião de alinhamento é livre desde que solicitado com antecedência mínima de 12 horas em relação ao horário confirmado. Ausência sem aviso prévio ou atraso superior a 15 minutos encerra a chamada como no-show e exige nova marcação conforme a disponibilidade vigente da agenda da Norma.",
  },
  {
    code: "05",
    title: "Aprovação Tácita",
    body: "Após a publicação de uma apresentação na Área do Cliente, caso não haja manifestação (aprovação ou solicitação consolidada de revisão) no prazo de 10 dias úteis, a etapa é encerrada e aprovada automaticamente para continuidade ou entrega final do projeto.",
  },
  {
    code: "06",
    title: "Cancelamento, Reembolso e Abandono",
    body: "Até 7 dias corridos após o pagamento (desde que a reunião de alinhamento não tenha sido realizada nem a produção iniciada): 100% de reembolso conforme o Código de Defesa do Consumidor. Após 7 dias e antes da reunião de alinhamento: 90% de reembolso (retenção operacional de 10%). Após a reunião realizada e antes da 1ª apresentação: 60% de reembolso (retenção de 40% pelas horas técnicas executadas). Após a 1ª apresentação entregue: sem reembolso. Inatividade superior a 60 dias corridos sem envio do briefing caracteriza encerramento por abandono sem estorno.",
  },
  {
    code: "07",
    title: "Propriedade Intelectual e Portfólio",
    body: "Os direitos patrimoniais das peças finais aprovadas são transferidos integralmente ao contratante após a quitação integral do pedido e a aprovação final na Área do Cliente. Estudos intermediários e alternativas descartadas permanecem sob titularidade da Norma. Salvo acordo de confidencialidade contratado à parte, a Norma pode exibir o projeto aprovado em seu portfólio institucional e materiais de apresentação.",
  },
] as const;

export default function TermsPage() {
  return (
    <section className="mx-auto max-w-4xl px-4 pt-28 pb-20 xl:px-0">
      <Link
        href="/#pacotes"
        className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-xs font-medium text-muted hover:border-ink/40 hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
        Voltar aos pacotes
      </Link>

      <div className="mt-6 rounded-[28px] border border-border bg-surface p-8 sm:p-10">
        <NormaLogo className="h-5 w-auto text-ink" />
        <SectionTag className="mt-5">DOCUMENTO CONTRATUAL — NORMA DESIGN</SectionTag>
        <h1 className="mt-3 text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.15] font-bold tracking-[-0.025em] text-ink">
          Termos de Contratação e Escopo da Norma
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Estes termos regulam todas as contratações online realizadas na
          plataforma Norma — Sistemas de Marca. Ao marcar o aceite no checkout, o
          cliente concorda integralmente com as cláusulas abaixo.
        </p>
      </div>

      <div className="mt-6 space-y-4">
        {CLAUSES.map((clause) => (
          <article
            key={clause.code}
            className="rounded-[24px] border border-border bg-surface p-6 sm:p-8"
          >
            <span className="inline-flex rounded-full bg-surface-alt px-3 py-0.5 font-mono text-[11px] font-semibold text-ink uppercase tabular-nums">
              Cláusula {clause.code}
            </span>
            <h2 className="mt-3 text-lg font-bold tracking-[-0.02em] text-ink">
              {clause.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {clause.body}
            </p>
          </article>
        ))}
      </div>

      <p className="mt-8 text-center font-mono text-xs text-subtle">
        Fuso horário de referência: America/Sao_Paulo (Horário de Brasília)
      </p>
    </section>
  );
}
