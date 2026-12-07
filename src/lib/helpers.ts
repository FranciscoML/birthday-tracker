export const MONTHS: Record<number, string> = {
  1: "Enero", 2: "Febrero", 3: "Marzo", 4: "Abril",
  5: "Mayo", 6: "Junio", 7: "Julio", 8: "Agosto",
  9: "Septiembre", 10: "Octubre", 11: "Noviembre", 12: "Diciembre",
};

export function formatBirthday(day: number, month: number, year?: number | null): string {
  const base = `${day} de ${MONTHS[month]}`;
  return year ? `${base} de ${year}` : base;
}

// Lima timezone (UTC-5, no DST) used for "today" calculations.
const APP_TIMEZONE = "America/Lima";

function getDatePartsInTZ(date: Date, timeZone = APP_TIMEZONE) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { year: get("year"), month: get("month"), day: get("day") };
}

function utcDateFromYMD(year: number, month: number, day: number): number {
  return Date.UTC(year, month - 1, day);
}

export function calcAge(year: number | null, _month?: number, _day?: number): number | null {
  if (!year) return null;
  const today = getDatePartsInTZ(new Date());
  return today.year - year;
}

export function daysUntilBirthday(day: number, month: number): number {
  const today = getDatePartsInTZ(new Date());
  const todayUTC = utcDateFromYMD(today.year, today.month, today.day);
  let nextUTC = utcDateFromYMD(today.year, month, day);
  if (nextUTC < todayUTC) nextUTC = utcDateFromYMD(today.year + 1, month, day);
  return Math.round((nextUTC - todayUTC) / (1000 * 60 * 60 * 24));
}

export function isToday(day: number, month: number): boolean {
  const today = getDatePartsInTZ(new Date());
  return today.day === day && today.month === month;
}
