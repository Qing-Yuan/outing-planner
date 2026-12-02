// Calendar-date helpers. Dates are "YYYY-MM-DD" strings and months are
// "YYYY-MM" strings, so there are no time zone surprises. "Today" is taken
// in Singapore time.

export type YearMonth = { year: number; month: number }; // month: 1-12

const DATE_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;

export function todayInSingapore(now: Date = new Date()): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Singapore",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function toMonthKey({ year, month }: YearMonth): string {
  return `${year}-${String(month).padStart(2, "0")}`;
}

/** Parses "YYYY-MM". Returns null for anything else. */
export function parseMonthKey(key: string): YearMonth | null {
  const m = MONTH_RE.exec(key);
  return m ? { year: Number(m[1]), month: Number(m[2]) } : null;
}

/** True if `date` is a real calendar date in "YYYY-MM-DD" form. */
export function isValidDate(date: string): boolean {
  if (!DATE_RE.test(date)) return false;
  const [y, m, d] = date.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  return utc.getUTCMonth() === m - 1 && utc.getUTCDate() === d;
}

export function isDateInMonth(date: string, ym: YearMonth): boolean {
  return isValidDate(date) && date.startsWith(`${toMonthKey(ym)}-`);
}

/**
 * The dates from `dates` between `a` and `b` inclusive (in either order),
 * skipping any before `today`. Used for click-and-drag range selection.
 */
export function rangeBetween(dates: string[], today: string, a: string, b: string): string[] {
  const [from, to] = a <= b ? [a, b] : [b, a];
  return dates.filter((d) => d >= from && d <= to && d >= today);
}

/** The current month and the following `count - 1` months. */
export function upcomingMonths(today: string, count: number): YearMonth[] {
  const [year, month] = today.split("-").map(Number);
  return Array.from({ length: count }, (_, i) => {
    const index = month - 1 + i;
    return { year: year + Math.floor(index / 12), month: (index % 12) + 1 };
  });
}

function utcDate(date: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/** 0 = Sunday ... 6 = Saturday */
export function weekdayIndex(date: string): number {
  return utcDate(date).getUTCDay();
}

/** e.g. "Sat 18 Jan" */
export function formatDate(date: string): string {
  return new Intl.DateTimeFormat("en-SG", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(utcDate(date));
}

/** e.g. "Saturday, 18 January": used for screen reader labels. */
export function formatLongDate(date: string): string {
  return new Intl.DateTimeFormat("en-SG", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(utcDate(date));
}

/** e.g. "January 2027" */
export function formatMonth({ year, month }: YearMonth): string {
  return new Intl.DateTimeFormat("en-SG", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));
}
