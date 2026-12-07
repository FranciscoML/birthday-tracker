import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import {
  ValidationError,
  isValidId,
  parseBirthdayForm,
} from "@/lib/validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  if (!isValidId(params.id)) return errorResponse("ID inválido", 400);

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
      .update({
        name: form.name,
        note: form.note,
        day: form.day,
        month: form.month,
        year: form.year,
      })
      .eq("id", params.id)
      .select()
      .maybeSingle();

    if (error) return errorResponse(error.message, 500);
    if (!data) return errorResponse("Cumpleaños no encontrado", 404);
    return NextResponse.json(data);
  } catch (e: any) {
    return errorResponse(e?.message || "Error interno", 500);
  }
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  if (!isValidId(params.id)) return errorResponse("ID inválido", 400);

  try {
    const { data, error } = await getSupabaseAdmin()
      .from("birthdays")
      .delete()
      .eq("id", params.id)
      .select("id")
      .maybeSingle();

    if (error) return errorResponse(error.message, 500);
    if (!data) return errorResponse("Cumpleaños no encontrado", 404);
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return errorResponse(e?.message || "Error interno", 500);
  }
}
