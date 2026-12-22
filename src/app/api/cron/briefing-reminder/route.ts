import { NextResponse } from "next/server";
import { sendEmail02BriefingReminder } from "@/lib/email/templates";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

function isAuthorizedCron(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

export async function GET(request: Request) {
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = createSupabaseAdminClient();
    const cutoff = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();

    const { data: pendingBriefings, error } = await supabase
      .from("briefings")
      .select(
        "id, order_id, orders!inner(id, status, client_id, profiles!inner(email, company_name))",
      )
      .eq("status", "draft")
      .is("reminder_sent_at", null)
      .lte("created_at", cutoff);

    if (error) {
      throw new Error(error.message);
    }

    const appUrl = (
      process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
    ).replace(/\/$/, "");

    let sentCount = 0;

    for (const row of pendingBriefings ?? []) {
      const order = row.orders as unknown as {
        id: string;
        status: string;
        profiles: { email: string; company_name: string | null };
      };

      if (order.status !== "awaiting_briefing") continue;

      await sendEmail02BriefingReminder({
        to: order.profiles.email,
        companyName: order.profiles.company_name ?? "sua marca",
        portalUrl: `${appUrl}/app/pedidos/${order.id}`,
      });

      await supabase
        .from("briefings")
        .update({ reminder_sent_at: new Date().toISOString() })
        .eq("id", row.id);

      sentCount += 1;
    }

    return NextResponse.json({
      ok: true,
      checked: pendingBriefings?.length ?? 0,
      remindersSent: sentCount,
    });
  } catch (err) {
    console.error("[GET /api/cron/briefing-reminder]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao processar cron." },
      { status: 500 },
    );
  }
}
