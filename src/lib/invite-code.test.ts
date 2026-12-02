import { describe, expect, it } from "vitest";
import { generateInviteCode, normalizeInviteCode } from "./invite-code";
import { INVITE_CODE_LENGTH } from "./limits";

describe("generateInviteCode", () => {
  it("makes codes without look-alike characters", () => {
    for (let i = 0; i < 200; i++) {
      const code = generateInviteCode();
      expect(code).toHaveLength(INVITE_CODE_LENGTH);
      expect(code).toMatch(/^[A-HJKMNP-Z2-9]+$/);
    }
  });

  it("makes codes long enough to resist guessing", () => {
    expect(generateInviteCode().length).toBeGreaterThanOrEqual(10);
  });
});

describe("normalizeInviteCode", () => {
  it("accepts lowercase, spaces and dashes", () => {
    expect(normalizeInviteCode(" k7m-x2q ")).toBe("K7MX2Q");
  });
});
