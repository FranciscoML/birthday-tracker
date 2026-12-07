import type { BirthdayFormData } from "@/types";

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

function parseInteger(value: unknown, field: string): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(n)) {
    throw new ValidationError(`El campo "${field}" debe ser un número entero`);
  }
  return n;
}

export function parseBirthdayForm(body: unknown): BirthdayFormData {
  if (!body || typeof body !== "object") {
    throw new ValidationError("Cuerpo de la solicitud inválido");
  }

  const raw = body as Record<string, unknown>;

  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  if (!name) throw new ValidationError("El nombre es requerido");
  if (name.length > 200) throw new ValidationError("El nombre es demasiado largo");

  const noteRaw = typeof raw.note === "string" ? raw.note.trim() : "";
  const note = noteRaw || null;
  if (note && note.length > 500) throw new ValidationError("La nota es demasiado larga");

  const day = parseInteger(raw.day, "day");
  if (day < 1 || day > 31) throw new ValidationError("El día debe estar entre 1 y 31");

  const month = parseInteger(raw.month, "month");
  if (month < 1 || month > 12) throw new ValidationError("El mes debe estar entre 1 y 12");

  // Reject impossible dates such as 31 de febrero.
  const maxDay = new Date(2000, month, 0).getDate();
  if (day > maxDay) throw new ValidationError(`El día ${day} no existe en el mes ${month}`);

  let year: number | null = null;
  if (raw.year !== null && raw.year !== undefined && raw.year !== "") {
    year = parseInteger(raw.year, "year");
    const currentYear = new Date().getFullYear();
    if (year < 1900 || year > currentYear) {
      throw new ValidationError(`El año debe estar entre 1900 y ${currentYear}`);
    }
  }

  return { name, note, day, month, year };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidId(id: string): boolean {
  return UUID_RE.test(id);
}

export function parsePushSubscription(body: unknown): {
  endpoint: string;
  p256dh: string;
  auth: string;
} {
  if (!body || typeof body !== "object") {
    throw new ValidationError("Cuerpo de la solicitud inválido");
  }
  const raw = body as Record<string, unknown>;
  const keys = (raw.keys ?? {}) as Record<string, unknown>;

  const endpoint = typeof raw.endpoint === "string" ? raw.endpoint.trim() : "";
  const p256dh = typeof keys.p256dh === "string" ? keys.p256dh.trim() : "";
  const auth = typeof keys.auth === "string" ? keys.auth.trim() : "";

  if (!endpoint || !p256dh || !auth) {
    throw new ValidationError("Suscripción push inválida");
  }
  if (!/^https?:\/\//i.test(endpoint)) {
    throw new ValidationError("Endpoint de suscripción inválido");
  }
  if (endpoint.length > 2000) {
    throw new ValidationError("Endpoint de suscripción demasiado largo");
  }

  return { endpoint, p256dh, auth };
}
