// Ranks the dates of a planning month by how many people can make them.
// Pure function (no database access) so it is easy to test.

export type UnavailableEntry = { userId: string; date: string };

export type RankedDate = {
  date: string; // "YYYY-MM-DD"
  unavailableUserIds: string[];
  freeCount: number;
  isHoliday: boolean;
};

export type RankInput = {
  year: number;
  month: number; // 1-12
  /** Members who tapped "done" for this month. Only they are counted. */
  respondedUserIds: string[];
  unavailable: UnavailableEntry[];
  isHoliday: (date: string) => boolean;
  /** Dates before this ("YYYY-MM-DD") are skipped. Omit to include every day. */
  today?: string;
};

/** All dates in a month as "YYYY-MM-DD" strings. */
export function datesInMonth(year: number, month: number): string[] {
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const mm = String(month).padStart(2, "0");
  return Array.from(
    { length: days },
    (_, i) => `${year}-${mm}-${String(i + 1).padStart(2, "0")}`,
  );
}

/**
 * Ranking order:
 * 1. Fewest people unavailable.
 * 2. On a tie, non-holidays before public holidays.
 * 3. On a further tie, earliest date first.
 */
export function rankDates(input: RankInput): RankedDate[] {
  const responded = new Set(input.respondedUserIds);

  const unavailableByDate = new Map<string, Set<string>>();
  for (const { userId, date } of input.unavailable) {
    if (!responded.has(userId)) continue;
    let users = unavailableByDate.get(date);
    if (!users) unavailableByDate.set(date, (users = new Set()));
    users.add(userId);
  }

  return datesInMonth(input.year, input.month)
    .filter((date) => !input.today || date >= input.today)
    .map((date) => {
      const unavailableUserIds = [...(unavailableByDate.get(date) ?? [])].sort();
      return {
        date,
        unavailableUserIds,
        freeCount: responded.size - unavailableUserIds.length,
        isHoliday: input.isHoliday(date),
      };
    })
    .sort(
      (a, b) =>
        a.unavailableUserIds.length - b.unavailableUserIds.length ||
        Number(a.isHoliday) - Number(b.isHoliday) ||
        a.date.localeCompare(b.date),
    );
}
