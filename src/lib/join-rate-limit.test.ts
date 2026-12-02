import { describe, expect, it } from "vitest";
import {
  clientIpFromForwardedFor,
  failedJoinWindowStart,
  isJoinRateLimited,
  rateLimitIp,
} from "./join-rate-limit";
import {
  FAILED_JOIN_WINDOW_MINUTES,
  MAX_FAILED_JOINS_PER_IP,
  MAX_FAILED_JOINS_PER_USER,
} from "./limits";

describe("isJoinRateLimited", () => {
  it("allows attempts up to and including the limit", () => {
    expect(isJoinRateLimited({ byUser: 1, byIp: 1 })).toBe(false);
    expect(
      isJoinRateLimited({ byUser: MAX_FAILED_JOINS_PER_USER, byIp: MAX_FAILED_JOINS_PER_IP }),
    ).toBe(false);
  });

  it("refuses once a user goes past the per-user limit", () => {
    expect(isJoinRateLimited({ byUser: MAX_FAILED_JOINS_PER_USER + 1, byIp: 0 })).toBe(true);
  });

  it("refuses once an IP goes past the per-IP limit, whoever the user is", () => {
    expect(isJoinRateLimited({ byUser: 1, byIp: MAX_FAILED_JOINS_PER_IP + 1 })).toBe(true);
  });
});

describe("failedJoinWindowStart", () => {
  it("is the window length before now", () => {
    const now = new Date("2027-02-01T12:00:00Z");
    expect(now.getTime() - failedJoinWindowStart(now).getTime()).toBe(
      FAILED_JOIN_WINDOW_MINUTES * 60_000,
    );
  });
});

describe("rateLimitIp", () => {
  it("ignores the header unless the proxy is trusted", () => {
    expect(rateLimitIp("203.0.113.7", false)).toBeNull();
    expect(rateLimitIp(null, false)).toBeNull();
  });

  it("uses the header's client IP when the proxy is trusted", () => {
    expect(rateLimitIp("1.2.3.4, 198.51.100.2", true)).toBe("198.51.100.2");
    expect(rateLimitIp(null, true)).toBeNull();
  });
});

describe("clientIpFromForwardedFor", () => {
  it("returns null without a usable header", () => {
    expect(clientIpFromForwardedFor(null)).toBeNull();
    expect(clientIpFromForwardedFor("")).toBeNull();
    expect(clientIpFromForwardedFor(" , ")).toBeNull();
  });

  it("uses the last entry, the one added by the nearest proxy", () => {
    expect(clientIpFromForwardedFor("203.0.113.7")).toBe("203.0.113.7");
    expect(clientIpFromForwardedFor("1.2.3.4, 198.51.100.2")).toBe("198.51.100.2");
    expect(clientIpFromForwardedFor("::1")).toBe("::1");
  });

  it("caps the length of what gets stored", () => {
    expect(clientIpFromForwardedFor("x".repeat(500))).toHaveLength(64);
  });
});
