import Link from "next/link";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/components/portal/sign-out-button";
import { NormaLogo } from "@/components/ui/norma-logo";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/admin");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, email")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    redirect("/app");
  }

  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <header className="sticky top-0 z-40 border-b border-border bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between gap-4 px-4 xl:px-0">
          <Link href="/admin" className="flex items-center gap-3">
            <NormaLogo className="h-4 w-auto text-ink sm:h-5" />
            <span className="rounded-full bg-ink px-3 py-0.5 font-mono text-[10px] font-semibold text-lime uppercase">
              Admin Estúdio
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/app"
              className="rounded-full border border-border bg-surface px-4 py-2 text-xs font-medium text-ink hover:border-ink/40"
            >
              Visão Cliente
            </Link>
            <SignOutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1180px] flex-1 px-4 py-10 xl:px-0">
        {children}
      </main>
    </div>
  );
}
