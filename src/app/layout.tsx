import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Norma — Sistemas de Marca",
    template: "%s | Norma",
  },
  description:
    "Identidade visual e branding com escopo fechado, preço fixo e prazo claro.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-bg font-ui text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
