/**
 * Business day calculation utilities for Brazil (America/Sao_Paulo).
 * Ignores Saturdays, Sundays, and Brazilian national holidays.
 */

const FIXED_BR_HOLIDAYS_MM_DD = new Set([
  "01-01", // Confraternização Universal
  "04-21", // Tiradentes
  "05-01", // Dia do Trabalho
  "09-07", // Independência do Brasil
  "10-12", // Nossa Senhora Aparecida
  "11-02", // Finados
  "11-15", // Proclamação da República
  "11-20", // Dia Nacional de Zumbi e da Consciência Negra
  "12-25", // Natal
]);

function getEasterDate(year: number): Date {
  // Anonymous Gregorian algorithm
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}

function formatUtcYmd(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getMovableBrHolidays(year: number): Set<string> {
  const easter = getEasterDate(year);
  const shift = (days: number) => {
    const dt = new Date(easter.getTime());
    dt.setUTCDate(dt.getUTCDate() + days);
    return formatUtcYmd(dt);
  };

  return new Set([
    shift(-48), // Segunda-feira de Carnaval
    shift(-47), // Terça-feira de Carnaval
    shift(-2), // Sexta-feira Santa
    shift(60), // Corpus Christi
  ]);
}

export function isBrazilianBusinessDay(date: Date): boolean {
  const dayOfWeek = date.getUTCDay();
  if (dayOfWeek === 0 || dayOfWeek === 6) {
    return false;
  }

  const ymd = formatUtcYmd(date);
  const mmDd = ymd.slice(5);
  if (FIXED_BR_HOLIDAYS_MM_DD.has(mmDd)) {
    return false;
  }

  const movable = getMovableBrHolidays(date.getUTCFullYear());
  return !movable.has(ymd);
}

/**
 * Adds N business days starting from the next business day after `startDate`.
 * Returns ISO date string (YYYY-MM-DD) for Postgres `date` columns.
 */
export function addBusinessDays(startDate: Date, businessDays: number): string {
  const cursor = new Date(
    Date.UTC(
      startDate.getUTCFullYear(),
      startDate.getUTCMonth(),
      startDate.getUTCDate(),
    ),
  );

  let remaining = Math.max(0, businessDays);
  while (remaining > 0) {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    if (isBrazilianBusinessDay(cursor)) {
      remaining -= 1;
    }
  }

  return formatUtcYmd(cursor);
}

/**
 * Counts how many business days remain between `fromDate` (exclusive) and `dueDate` (inclusive).
 */
export function countRemainingBusinessDays(
  fromDate: Date,
  dueDateIso: string,
): number {
  const [year, month, day] = dueDateIso.split("-").map(Number);
  const target = new Date(Date.UTC(year, month - 1, day));
  const cursor = new Date(
    Date.UTC(
      fromDate.getUTCFullYear(),
      fromDate.getUTCMonth(),
      fromDate.getUTCDate(),
    ),
  );

  if (cursor >= target) {
    return 0;
  }

  let count = 0;
  while (cursor < target) {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    if (isBrazilianBusinessDay(cursor)) {
      count += 1;
    }
  }

  return count;
}
