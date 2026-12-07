import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import { ValidationError, parseBirthdayForm } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function GET() {
  try {
    const { data, error } = await getSupabaseAdmin()
      .from("birthdays")
      .select("*")
      .order("month", { ascending: true })
      .order("day", { ascending: true });

    if (error) return errorResponse(error.message, 500);
    return NextResponse.json(data ?? []);
  } catch (e: any) {
    return errorResponse(e?.message || "Error interno", 500);
  }
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return errorResponse("JSON inválido", 400);
  }

  let form;
  try {
    form = parseBirthdayForm(body);
  } catch (e) {
    if (e instanceof ValidationError) return errorResponse(e.message, 400);
    throw e;
  }

  try {
    const { data, error } = await getSupabaseAdmin()
      .from("birthdays")
      .insert({
        name: form.name,
        note: form.note,
        day: form.day,
        month: form.month,
        year: form.year,
      })
      .select()
      .single();

    if (error) return errorResponse(error.message, 500);
    return NextResponse.json(data, { status: 201 });
  } catch (e: any) {
    return errorResponse(e?.message || "Error interno", 500);
  }
}
