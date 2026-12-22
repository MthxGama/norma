import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/components/portal/login-form";
import { SectionTag } from "@/components/ui";
import { NormaLogo } from "@/components/ui/norma-logo";

export const metadata: Metadata = {
  title: "Entrar na Área do Cliente",
};

export default function LoginPage() {
  return (
    <section className="mx-auto grid max-w-[1000px] grid-cols-1 gap-6 px-4 pt-32 pb-24 md:grid-cols-12 xl:px-0">
      <div className="flex flex-col justify-between rounded-[28px] bg-ink p-8 text-white md:col-span-5">
        <div>
          <NormaLogo className="h-5 w-auto text-white" />
          <SectionTag light className="mt-8">
            PORTAL DO CLIENTE
          </SectionTag>
          <h1 className="mt-3 text-3xl leading-[1.15] font-bold tracking-[-0.025em]">
            Acompanhe cada etapa do seu projeto sem ruído.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-white/70">
            Briefing estruturado, agendamento de alinhamento, apresentações e
            downloads finais em um único ambiente seguro.
          </p>
        </div>

        <div className="mt-10 rounded-[16px] border border-white/10 bg-white/[0.04] p-4 font-mono text-[11px] text-white/65">
          Escopo fechado • Fluxo linear 01→06 • SLA transparente
        </div>
      </div>

      <div className="rounded-[28px] border border-border bg-surface p-8 text-ink shadow-xs md:col-span-7 sm:p-10">
        <SectionTag>ACESSO AO PORTAL</SectionTag>
        <h2 className="mt-3 text-2xl font-bold tracking-[-0.02em]">
          Entrar na Área do Cliente
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Entre com sua senha ou receba um link mágico no e-mail utilizado na
          contratação.
        </p>

        <Suspense
          fallback={
            <div className="mt-6 text-xs text-muted">Carregando...</div>
          }
        >
          <LoginForm />
        </Suspense>
      </div>
    </section>
  );
}
