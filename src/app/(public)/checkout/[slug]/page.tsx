import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { getPackageBySlug } from "@/lib/catalog";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { SectionTag } from "@/components/ui";

interface CheckoutPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: CheckoutPageProps): Promise<Metadata> {
  const { slug } = await params;
  const pkg = getPackageBySlug(slug);
  return {
    title: pkg ? `Checkout — ${pkg.name}` : "Pacote não encontrado",
  };
}

async function checkWeeklyFastTrackAvailability(): Promise<boolean> {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    return true;
  }

  try {
    const supabase = createSupabaseAdminClient();
    const now = new Date();
    const dayOfWeek = now.getUTCDay();
    const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    const weekStart = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() - diffToMonday,
      ),
    );

    const { count } = await supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("is_fast_track", true)
      .neq("status", "canceled")
      .gte("created_at", weekStart.toISOString());

    return (count ?? 0) < 1;
  } catch {
    return true;
  }
}

export default async function CheckoutPage({ params }: CheckoutPageProps) {
  const { slug } = await params;
  const pkg = getPackageBySlug(slug);

  if (!pkg) {
    notFound();
  }

  const fastTrackAvailable = await checkWeeklyFastTrackAvailability();

  return (
    <section className="mx-auto max-w-[1180px] px-4 pt-28 pb-20 xl:px-0">
      <div className="mb-8">
        <Link
          href="/#pacotes"
          className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-xs font-medium text-muted transition-colors hover:border-ink/40 hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
          Voltar aos pacotes
        </Link>
        <div className="mt-5">
          <SectionTag>CHECKOUT TRANSPARENTE • PACOTE {pkg.code}</SectionTag>
          <h1 className="mt-2 text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.15] font-bold tracking-[-0.025em] text-ink">
            {pkg.name}
          </h1>
        </div>
      </div>

      <CheckoutForm pkg={pkg} fastTrackAvailable={fastTrackAvailable} />
    </section>
  );
}
