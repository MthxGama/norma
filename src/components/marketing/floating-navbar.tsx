"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { NormaLogo } from "@/components/ui/norma-logo";

const NAV_LINKS = [
  { href: "/#inicio", label: "Início" },
  { href: "/#como-funciona", label: "Como funciona" },
  { href: "/portfolio", label: "Portfólio" },
  { href: "/#pacotes", label: "Pacotes" },
  { href: "/#duvidas", label: "Dúvidas" },
] as const;

export function FloatingNavbar() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 36);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 transition-all duration-300 xl:px-0">
      <div
        className={`mx-auto flex items-center justify-between border transition-all duration-300 ${
          scrolled
            ? "mt-3 h-[60px] max-w-[1040px] rounded-full border-border/90 bg-white/85 px-4 shadow-floating backdrop-blur-md"
            : "mt-0 h-[72px] max-w-[1180px] rounded-none border-transparent bg-transparent px-2 xl:px-0"
        }`}
      >
        <Link
          href="/#inicio"
          aria-label="Norma, início"
          className="flex items-center gap-2.5 pl-1"
        >
          <NormaLogo
            className={`w-auto text-ink transition-all duration-300 ${
              scrolled ? "h-4" : "h-5"
            }`}
          />
        </Link>

        <nav
          aria-label="Navegação principal"
          className="hidden items-center gap-7 lg:flex"
        >
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-xs font-medium text-ink transition-colors hover:text-muted"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/login"
            className={`hidden items-center rounded-full border border-border bg-white/80 px-4 text-xs font-medium text-ink transition-all duration-200 hover:border-ink/40 sm:inline-flex ${
              scrolled ? "h-9" : "h-10"
            }`}
          >
            Área do Cliente
          </Link>

          <Link
            href="/#pacotes"
            className={`group relative inline-flex items-center justify-center gap-1.5 overflow-hidden whitespace-nowrap rounded-full border border-white/70 bg-cta px-4 text-xs font-semibold text-ink shadow-floating transition-all duration-200 hover:scale-[1.02] hover:bg-accent-hover ${
              scrolled ? "h-9" : "h-10"
            }`}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-3 top-0.5 h-1/2 rounded-full bg-gradient-to-b from-white/70 to-transparent"
            />
            <span className="relative">Escolher pacote</span>
            <ArrowUpRight className="relative h-3.5 w-3.5" strokeWidth={2} />
          </Link>
        </div>
      </div>
    </header>
  );
}
