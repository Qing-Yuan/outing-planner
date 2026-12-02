// Limits shared by server code and client forms. Keep this file free of
// server-only imports so client components can use it.

export const MAX_MEMBERS = 10;
export const MAX_GROUP_NAME_LENGTH = 50;
/**
 * Length of newly created invite codes (31^10, about 8 x 10^14 possible codes).
 * Codes never change, so groups created before this was raised keep their
 * shorter (6-character) codes, and those still work.
 */
export const INVITE_CODE_LENGTH = 10;
/** How many months ahead (including the current one) a month can be opened. */
export const OPENABLE_MONTHS = 12;

/** Joining with a wrong invite code is limited to this many tries per window... */
export const MAX_FAILED_JOINS_PER_USER = 10;
/** ...and per IP address (higher, since friends may share a network). */
export const MAX_FAILED_JOINS_PER_IP = 20;
export const FAILED_JOIN_WINDOW_MINUTES = 15;
