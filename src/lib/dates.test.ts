import { describe, expect, it } from "vitest";
import {
  formatDate,
  formatLongDate,
  formatMonth,
  isDateInMonth,
  isValidDate,
  parseMonthKey,
  rangeBetween,
  todayInSingapore,
  toMonthKey,
  upcomingMonths,
  weekdayIndex,
} from "./dates";

describe("todayInSingapore", () => {
  it("uses Singapore time, not UTC", () => {
    // 16:30 UTC on 31 Dec is already 1 Jan in Singapore (UTC+8).
    expect(todayInSingapore(new Date("2026-12-31T16:30:00Z"))).toBe("2027-01-01");
    expect(todayInSingapore(new Date("2026-12-31T15:59:00Z"))).toBe("2026-12-31");
  });
});

describe("month keys", () => {
  it("round-trips", () => {
    expect(parseMonthKey("2027-01")).toEqual({ year: 2027, month: 1 });
    expect(toMonthKey({ year: 2027, month: 1 })).toBe("2027-01");
  });

  it("rejects malformed keys", () => {
    for (const bad of ["2027-13", "2027-00", "2027-1", "27-01", "2027-01-01", ""]) {
      expect(parseMonthKey(bad)).toBeNull();
    }
  });
});

describe("isValidDate / isDateInMonth", () => {
  it("rejects impossible dates", () => {
    expect(isValidDate("2027-02-29")).toBe(false);
    expect(isValidDate("2028-02-29")).toBe(true);
    expect(isValidDate("2027-04-31")).toBe(false);
    expect(isValidDate("2027-1-01")).toBe(false);
  });

  it("checks the date is inside the month", () => {
    expect(isDateInMonth("2027-01-31", { year: 2027, month: 1 })).toBe(true);
    expect(isDateInMonth("2027-02-01", { year: 2027, month: 1 })).toBe(false);
  });
});

describe("rangeBetween", () => {
  const jan = Array.from({ length: 31 }, (_, i) => `2027-01-${String(i + 1).padStart(2, "0")}`);

  it("selects an inclusive range dragged in either direction", () => {
    const forward = rangeBetween(jan, "2027-01-01", "2027-01-05", "2027-01-08");
    expect(forward).toEqual(["2027-01-05", "2027-01-06", "2027-01-07", "2027-01-08"]);
    expect(rangeBetween(jan, "2027-01-01", "2027-01-08", "2027-01-05")).toEqual(forward);
  });

  it("is a single day when start and end match", () => {
    expect(rangeBetween(jan, "2027-01-01", "2027-01-10", "2027-01-10")).toEqual(["2027-01-10"]);
  });

  it("skips past days", () => {
    expect(rangeBetween(jan, "2027-01-30", "2027-01-28", "2027-01-31")).toEqual([
      "2027-01-30",
      "2027-01-31",
    ]);
  });
});

describe("upcomingMonths", () => {
  it("rolls over into the next year", () => {
    expect(upcomingMonths("2026-11-15", 3).map(toMonthKey)).toEqual([
      "2026-11",
      "2026-12",
      "2027-01",
    ]);
  });
});

describe("formatting", () => {
  it("formats dates and months", () => {
    expect(weekdayIndex("2027-01-02")).toBe(6); // Saturday
    expect(formatDate("2027-01-02")).toMatch(/Sat.*2.*Jan/);
    expect(formatLongDate("2027-01-02")).toMatch(/^Saturday,? 2 January$/);
    expect(formatMonth({ year: 2027, month: 1 })).toBe("January 2027");
  });
});
