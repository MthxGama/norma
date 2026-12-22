import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const uploadDeliverablesSchema = z.object({
  zipStoragePath: z.string().min(3, "Informe o caminho do arquivo .ZIP no bucket final-packages."),
  brandbookStoragePath: z.string().optional().nullable(),
});

/**
 * GET /api/orders/[id]/deliverables
 * Regra #8: gera URL assinada para `final-packages` SOMENTE quando orders.status === 'completed'
 * (ou para admin). Também gera URL assinada de apresentações PDF quando ?bucket=stage-presentations&path=...
 */
export async function GET(request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const bucketParam = searchParams.get("bucket") ?? "final-packages";
    const pathParam = searchParams.get("path");

    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    const isAdmin = profile?.role === "admin";

    const { data: order } = await supabase
      .from("orders")
      .select("id, client_id, status")
      .eq("id", id)
      .single();

    if (!order || (!isAdmin && order.client_id !== user.id)) {
      return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
    }

    const admin = createSupabaseAdminClient();

    if (bucketParam === "stage-presentations") {
      if (!pathParam || !pathParam.startsWith(`${order.id}/`)) {
        return NextResponse.json(
          { error: "Caminho de apresentação inválido." },
          { status: 400 },
        );
      }

      const { data: signed, error } = await admin.storage
        .from("stage-presentations")
        .createSignedUrl(pathParam, 300);

      if (error || !signed) {
        return NextResponse.json(
          { error: error?.message ?? "Não foi possível gerar link de download." },
          { status: 500 },
        );
      }

      return NextResponse.json({ signedUrl: signed.signedUrl });
    }

    // Regra #8: bloqueio estrito para final-packages enquanto não estiver completed
    if (!isAdmin && order.status !== "completed") {
      return NextResponse.json(
        {
          error:
            "Os arquivos finais só são liberados para download após a aprovação final do projeto (status completed).",
        },
        { status: 403 },
      );
    }

    const { data: deliverable } = await admin
      .from("final_deliverables")
      .select("zip_storage_path, brandbook_storage_path")
      .eq("order_id", order.id)
      .single();

    if (!deliverable) {
      return NextResponse.json(
        { error: "Os arquivos finais ainda estão sendo preparados pelo estúdio." },
        { status: 404 },
      );
    }

    const targetPath =
      searchParams.get("asset") === "brandbook" && deliverable.brandbook_storage_path
        ? deliverable.brandbook_storage_path
        : deliverable.zip_storage_path;

    const { data: signed, error } = await admin.storage
      .from("final-packages")
      .createSignedUrl(targetPath, 300, { download: true });

    if (error || !signed) {
      return NextResponse.json(
        { error: error?.message ?? "Erro ao gerar link assinado do pacote final." },
        { status: 500 },
      );
    }

    return NextResponse.json({ signedUrl: signed.signedUrl });
  } catch (err) {
    console.error("[GET /api/orders/[id]/deliverables]", err);
    return NextResponse.json(
      { error: "Erro ao gerar URL assinada." },
      { status: 500 },
    );
  }
}

/**
 * POST /api/orders/[id]/deliverables — Admin registra caminhos dos arquivos finais enviados ao bucket
 */
export async function POST(request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "admin") {
      return NextResponse.json({ error: "Acesso restrito ao estúdio." }, { status: 403 });
    }

    const body: unknown = await request.json();
    const parsed = uploadDeliverablesSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dados inválidos." },
        { status: 400 },
      );
    }

    const admin = createSupabaseAdminClient();
    const { data: deliverable, error } = await admin
      .from("final_deliverables")
      .upsert(
        {
          order_id: id,
          zip_storage_path: parsed.data.zipStoragePath,
          brandbook_storage_path: parsed.data.brandbookStoragePath ?? null,
        },
        { onConflict: "order_id" },
      )
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, deliverable }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/orders/[id]/deliverables]", err);
    return NextResponse.json(
      { error: "Erro ao registrar arquivos finais." },
      { status: 500 },
    );
  }
}
