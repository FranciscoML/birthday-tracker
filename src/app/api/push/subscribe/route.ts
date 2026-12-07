import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import {
  ValidationError,
  parsePushSubscription,
} from "@/lib/validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return errorResponse("JSON inválido", 400);
  }

  let sub;
  try {
    sub = parsePushSubscription(body);
  } catch (e) {
    if (e instanceof ValidationError) return errorResponse(e.message, 400);
    throw e;
  }

  try {
    const { error } = await getSupabaseAdmin()
      .from("push_subscriptions")
      .upsert(sub, { onConflict: "endpoint" });

    if (error) return errorResponse(error.message, 500);
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return errorResponse(e?.message || "Error interno", 500);
  }
}

export async function DELETE(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return errorResponse("JSON inválido", 400);
  }

  const endpoint =
    body && typeof body === "object" && typeof (body as any).endpoint === "string"
      ? (body as any).endpoint.trim()
      : "";

  if (!endpoint) return errorResponse("Endpoint requerido", 400);

  try {
    const { error } = await getSupabaseAdmin()
      .from("push_subscriptions")
      .delete()
      .eq("endpoint", endpoint);

    if (error) return errorResponse(error.message, 500);
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return errorResponse(e?.message || "Error interno", 500);
  }
}
