// Pure helpers for rate limiting wrong invite codes (no DB, so they can be
// unit tested). The DB side lives in joinGroup in src/app/actions.ts.

import {
  FAILED_JOIN_WINDOW_MINUTES,
  MAX_FAILED_JOINS_PER_IP,
  MAX_FAILED_JOINS_PER_USER,
} from "@/lib/limits";

/** Start of the window in which failed joins are counted. */
export function failedJoinWindowStart(now: Date): Date {
  return new Date(now.getTime() - FAILED_JOIN_WINDOW_MINUTES * 60_000);
}

/**
 * Whether a join attempt must be refused. The counts include the attempt being
 * checked (it is recorded before counting, so parallel requests can't all slip
 * under the limit), so the limit is exceeded only when a count goes past it.
 */
export function isJoinRateLimited(counts: { byUser: number; byIp: number }): boolean {
  return counts.byUser > MAX_FAILED_JOINS_PER_USER || counts.byIp > MAX_FAILED_JOINS_PER_IP;
}

const MAX_IP_LENGTH = 64;

/**
 * The IP address to rate limit on, or null to rely on the per-user limit only.
 *
 * Only used when `trustProxyHeader` is set (TRUST_PROXY_IP_HEADER=true).
 * Without a proxy that overwrites `x-forwarded-for`, a client chooses the
 * header's value, so it could dodge the per-IP limit or lock someone else's
 * address out.
 */
export function rateLimitIp(forwardedFor: string | null, trustProxyHeader: boolean): string | null {
  return trustProxyHeader ? clientIpFromForwardedFor(forwardedFor) : null;
}

/**
 * The client's IP address from an `x-forwarded-for` header, or null.
 *
 * Uses the last (right-most) entry: that's the address the nearest proxy saw,
 * which a client can't forge when a proxy appends to the header. Next.js only
 * sets the header when it's missing, so without a proxy in front a client can
 * send any value (see rateLimitIp).
 */
export function clientIpFromForwardedFor(header: string | null): string | null {
  if (!header) return null;
  const last = header.split(",").at(-1)?.trim();
  if (!last) return null;
  return last.slice(0, MAX_IP_LENGTH);
}
