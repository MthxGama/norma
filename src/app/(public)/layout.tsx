import Link from "next/link";
import { FloatingNavbar } from "@/components/marketing/floating-navbar";
import { WhatsAppFloatingButton } from "@/components/marketing/whatsapp-button";
import { NormaLogo } from "@/components/ui/norma-logo";

export default function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <FloatingNavbar />

      <main className="flex-1">{children}</main>

      <WhatsAppFloatingButton />

      <footer className="overflow-hidden bg-ink text-white">
        <div className="mx-auto max-w-[1180px] px-4 py-16 xl:px-0">
          <div className="grid gap-10 border-b border-white/10 pb-12 md:grid-cols-12">
            <div className="md:col-span-5">
              <NormaLogo className="h-5 w-auto text-white" />
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/65">
                Agência online de design produtizado. Escopo fechado, preço
                transparente e processo previsível do briefing à entrega final.
              </p>
            </div>

            <div className="md:col-span-2">
              <p className="font-mono text-[11px] tracking-[0.12em] text-white/45 uppercase">
                Navegação
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-white/75">
                <li>
                  <Link href="/#inicio" className="hover:text-white">
                    Início
                  </Link>
                </li>
                <li>
                  <Link href="/#como-funciona" className="hover:text-white">
                    Como funciona
                  </Link>
                </li>
                <li>
                  <Link href="/portfolio" className="hover:text-white">
                    Portfólio e Materiais
                  </Link>
                </li>
                <li>
                  <Link href="/#pacotes" className="hover:text-white">
                    Pacotes
                  </Link>
                </li>
                <li>
                  <Link href="/#duvidas" className="hover:text-white">
                    Dúvidas
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3">
              <p className="font-mono text-[11px] tracking-[0.12em] text-white/45 uppercase">
                Pacotes Fechados
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-white/75">
                <li>
                  <Link href="/checkout/identidade-base" className="hover:text-white">
                    Identidade Visual Base — R$ 1.200
                  </Link>
                </li>
                <li>
                  <Link
                    href="/checkout/identidade-visual"
                    className="hover:text-white"
                  >
                    Identidade Visual Essencial — R$ 2.000
                  </Link>
                </li>
                <li>
                  <Link
                    href="/checkout/branding-completo"
                    className="hover:text-white"
                  >
                    Branding & Identidade Completa — R$ 3.900
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2">
              <p className="font-mono text-[11px] tracking-[0.12em] text-white/45 uppercase">
                Acesso & Legal
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-white/75">
                <li>
                  <Link href="/login" className="hover:text-lime">
                    Área do Cliente
                  </Link>
                </li>
                <li>
                  <Link href="/termos" className="hover:text-white">
                    Termos de Contratação
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-3 text-xs text-white/45 sm:flex-row sm:items-center sm:justify-between">
            <span>© {new Date().getFullYear()} Norma — Sistemas de Marca.</span>
            <span>Horário de referência: America/Sao_Paulo (BRT)</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
