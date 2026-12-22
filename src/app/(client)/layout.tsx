import Link from "next/link";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/components/portal/sign-out-button";
import { NormaLogo } from "@/components/ui/norma-logo";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function ClientPortalLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/app");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, email, role")
    .eq("id", user.id)
    .single();

  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <header className="sticky top-0 z-40 border-b border-border bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between gap-4 px-4 xl:px-0">
          <Link href="/app" className="flex items-center gap-3">
            <NormaLogo className="h-4 w-auto text-ink sm:h-5" />
            <span className="border-l border-border pl-3 text-xs font-medium text-muted">
              Área do Cliente
            </span>
          </Link>
          <div className="flex items-center gap-3">
            {profile?.role === "admin" && (
              <Link
                href="/admin"
                className="rounded-full bg-cta px-4 py-2 text-xs font-semibold text-ink transition-transform hover:scale-[1.02]"
              >
                Painel Admin
              </Link>
            )}
            <span className="hidden text-xs text-muted sm:inline">
              {profile?.email ?? user.email}
            </span>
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
