import { describe, expect, it } from "vitest";
import { datesInMonth, rankDates, type RankInput } from "./ranking";

const noHolidays = () => false;

function rank(overrides: Partial<RankInput>) {
  return rankDates({
    year: 2027,
    month: 1,
    respondedUserIds: ["a", "b", "c"],
    unavailable: [],
    isHoliday: noHolidays,
    ...overrides,
  });
}

describe("datesInMonth", () => {
  it("handles month lengths and leap years", () => {
    expect(datesInMonth(2027, 1)).toHaveLength(31);
    expect(datesInMonth(2027, 2)).toHaveLength(28);
    expect(datesInMonth(2028, 2)).toHaveLength(29);
    expect(datesInMonth(2027, 4).at(-1)).toBe("2027-04-30");
    expect(datesInMonth(2027, 12)[0]).toBe("2027-12-01");
  });
});

describe("rankDates", () => {
  it("ranks dates with fewer unavailable people first", () => {
    const result = rank({
      unavailable: [
        { userId: "a", date: "2027-01-01" },
        { userId: "b", date: "2027-01-01" },
        { userId: "a", date: "2027-01-02" },
      ],
    });
    expect(result[0].date).toBe("2027-01-03");
    expect(result.at(-1)).toMatchObject({
      date: "2027-01-01",
      unavailableUserIds: ["a", "b"],
      freeCount: 1,
    });
  });

  it("breaks ties by putting public holidays below ordinary days", () => {
    const result = rank({ isHoliday: (d) => d === "2027-01-01" });
    expect(result[0].date).toBe("2027-01-02");
    expect(result.at(-1)).toMatchObject({ date: "2027-01-01", isHoliday: true });
  });

  it("still ranks a conflict-free holiday above a busier ordinary day", () => {
    const result = rank({
      month: 2,
      isHoliday: (d) => d === "2027-02-06",
      unavailable: datesInMonth(2027, 2)
        .filter((d) => d !== "2027-02-06")
        .map((date) => ({ userId: "a", date })),
    });
    expect(result[0]).toMatchObject({ date: "2027-02-06", isHoliday: true });
  });

  it("ignores dates from members who have not tapped done", () => {
    const result = rank({
      respondedUserIds: ["a"],
      unavailable: [{ userId: "b", date: "2027-01-01" }],
    });
    expect(result[0]).toMatchObject({
      date: "2027-01-01",
      unavailableUserIds: [],
      freeCount: 1,
    });
  });

  it("skips dates before today", () => {
    const result = rank({ today: "2027-01-30" });
    expect(result.map((r) => r.date)).toEqual(["2027-01-30", "2027-01-31"]);
  });
});
