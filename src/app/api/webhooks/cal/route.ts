import { createHmac, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { formatDateTimePtBr } from "@/components/ui";
import { sendEmail04MeetingScheduled } from "@/lib/email/templates";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const calWebhookSchema = z.object({
  triggerEvent: z.enum([
    "BOOKING_CREATED",
    "BOOKING_RESCHEDULED",
    "BOOKING_CANCELLED",
  ]),
  payload: z.object({
    uid: z.string().min(1),
    startTime: z.string().min(1),
    metadata: z
      .object({
        orderId: z.string().uuid().optional(),
        videoCallUrl: z.string().url().optional(),
      })
      .optional(),
    responses: z
      .object({
        orderId: z.object({ value: z.string().uuid() }).optional(),
        email: z.object({ value: z.string().email() }).optional(),
      })
      .optional(),
    videoCallData: z
      .object({
        url: z.string().url().optional(),
      })
      .optional(),
  }),
});

function verifyCalSignature(
  rawBody: string,
  signature: string | null,
  secret: string | undefined,
): boolean {
  if (!secret || !signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-cal-signature-256");

  if (!verifyCalSignature(rawBody, signature, process.env.CAL_WEBHOOK_SECRET)) {
    return NextResponse.json({ error: "Invalid Cal.com signature" }, { status: 401 });
  }

  try {
    const parsed = calWebhookSchema.safeParse(JSON.parse(rawBody));
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Payload Cal.com inválido." },
        { status: 400 },
      );
    }

    const { triggerEvent, payload } = parsed.data;
    const orderId =
      payload.metadata?.orderId ?? payload.responses?.orderId?.value;

    if (!orderId) {
      return NextResponse.json(
        { error: "orderId ausente nos metadados do agendamento." },
        { status: 400 },
      );
    }

    const supabase = createSupabaseAdminClient();

    // Verifica Trava de Agenda: briefing DEVE estar submitted
    const { data: briefing } = await supabase
      .from("briefings")
      .select("status")
      .eq("order_id", orderId)
      .single();

    if (!briefing || briefing.status !== "submitted") {
      return NextResponse.json(
        { error: "Trava de Agenda: briefing ainda não foi enviado." },
        { status: 409 },
      );
    }

    const { data: order } = await supabase
      .from("orders")
      .select("id, status, profiles!inner(email, company_name)")
      .eq("id", orderId)
      .single();

    if (!order) {
      return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
    }

    const meetingUrl =
      payload.videoCallData?.url ?? payload.metadata?.videoCallUrl ?? null;

    if (triggerEvent === "BOOKING_CANCELLED") {
      await supabase
        .from("meetings")
        .update({ status: "canceled" })
        .eq("cal_booking_uid", payload.uid);

      if (order.status === "meeting_scheduled") {
        await supabase
          .from("orders")
          .update({ status: "ready_to_schedule" })
          .eq("id", order.id);
      }

      return NextResponse.json({ received: true, status: "canceled" });
    }

    // BOOKING_CREATED ou BOOKING_RESCHEDULED (idempotente via cal_booking_uid)
    const { error: meetingErr } = await supabase.from("meetings").upsert(
      {
        order_id: order.id,
        cal_booking_uid: payload.uid,
        scheduled_at: payload.startTime,
        meeting_url: meetingUrl,
        status: "scheduled",
      },
      { onConflict: "cal_booking_uid" },
    );

    if (meetingErr) {
      throw new Error(`Erro ao registrar reunião: ${meetingErr.message}`);
    }

    if (order.status === "ready_to_schedule") {
      await supabase
        .from("orders")
        .update({ status: "meeting_scheduled" })
        .eq("id", order.id);
    }

    const profile = order.profiles as unknown as {
      email: string;
      company_name: string | null;
    };
    const appUrl = (
      process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
    ).replace(/\/$/, "");

    await sendEmail04MeetingScheduled({
      to: profile.email,
      companyName: profile.company_name ?? "sua marca",
      formattedDateTime: formatDateTimePtBr(payload.startTime),
      meetingUrl,
      portalUrl: `${appUrl}/app/pedidos/${order.id}`,
    });

    return NextResponse.json({ received: true, orderStatus: "meeting_scheduled" });
  } catch (err) {
    console.error("[POST /api/webhooks/cal]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro no webhook Cal.com." },
      { status: 500 },
    );
  }
}
