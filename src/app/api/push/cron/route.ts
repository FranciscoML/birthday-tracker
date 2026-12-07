import { NextResponse } from "next/server";
import webpush from "web-push";
import { getSupabaseAdmin } from "@/lib/supabase";
import { isToday } from "@/lib/helpers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function jsonError(message: string, status = 500) {
  return NextResponse.json({ error: message }, { status });
}

export async function GET(req: Request) {
  // Protect the cron endpoint. Vercel Cron sends Authorization: Bearer <CRON_SECRET>.
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${cronSecret}`) {
      return jsonError("Unauthorized", 401);
    }
  }

  const vapidEmail = process.env.VAPID_EMAIL;
  const vapidPublic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const vapidPrivate = process.env.VAPID_PRIVATE_KEY;
  if (!vapidEmail || !vapidPublic || !vapidPrivate) {
    return jsonError("Push configuration is missing", 500);
  }

  let supabase;
  try {
    supabase = getSupabaseAdmin();
  } catch (e: any) {
    return jsonError(e?.message || "Supabase configuration is missing", 500);
  }

  webpush.setVapidDetails(vapidEmail, vapidPublic, vapidPrivate);

  const { data: birthdays, error: birthdaysError } = await supabase
    .from("birthdays")
    .select("name, day, month");

  if (birthdaysError) return jsonError(birthdaysError.message, 500);

  const todaysBirthdays = (birthdays ?? []).filter((b) =>
    typeof b.day === "number" && typeof b.month === "number" && isToday(b.day, b.month)
  );

  if (todaysBirthdays.length === 0) {
    return NextResponse.json({ sent: 0, birthdays: 0, reason: "no_birthdays_today" });
  }

  const names = todaysBirthdays.map((b) => b.name).join(", ");
  const payload = JSON.stringify({ title: "🎂 ¡Cumpleaños hoy!", body: names });

  const { data: subs, error: subsError } = await supabase
    .from("push_subscriptions")
    .select("endpoint, p256dh, auth");

  if (subsError) return jsonError(subsError.message, 500);

  let sent = 0;
  let removed = 0;
  for (const sub of subs ?? []) {
    if (!sub?.endpoint || !sub?.p256dh || !sub?.auth) continue;
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        payload
      );
      sent++;
    } catch (err: any) {
      const statusCode = err?.statusCode;
      // Remove only subscriptions that are gone/invalid.
      if (statusCode === 404 || statusCode === 410) {
        await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
        removed++;
      }
      // Other errors (transient/network) are ignored so we don't delete valid subs.
    }
  }

  return NextResponse.json({ sent, birthdays: todaysBirthdays.length, removed });
}
