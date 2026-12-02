"use server";

import { Prisma } from "@prisma/client";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { requireUserId } from "@/auth";
import { db } from "@/lib/db";
import {
  isDateInMonth,
  parseMonthKey,
  todayInSingapore,
  toMonthKey,
  upcomingMonths,
} from "@/lib/dates";
import { requireMembership } from "@/lib/groups";
import {
  DONE_LOCKED_MESSAGE,
  MONTH_NOT_OPENABLE_MESSAGE,
  PAST_DATE_MESSAGE,
} from "@/lib/messages";
import { MAX_GROUP_NAME_LENGTH, MAX_MEMBERS, OPENABLE_MONTHS } from "@/lib/limits";
import { generateInviteCode, normalizeInviteCode } from "@/lib/invite-code";

// Every action re-reads the session and re-checks membership on the server.
// Never trust ids or dates sent from the browser.

export type FormState = { error?: string };

function isUniqueViolation(e: unknown): boolean {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
}

// ---------- Groups ----------

export async function createGroup(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Give your group a name." };
  if (name.length > MAX_GROUP_NAME_LENGTH) {
    return { error: `Keep the name under ${MAX_GROUP_NAME_LENGTH} characters.` };
  }

  let groupId: string | undefined;
  // Retry on the rare invite-code collision.
  for (let attempt = 0; attempt < 5 && !groupId; attempt++) {
    try {
      const group = await db.group.create({
        data: {
          name,
          inviteCode: generateInviteCode(),
          members: { create: { userId } },
        },
      });
      groupId = group.id;
    } catch (e) {
      if (!isUniqueViolation(e)) throw e;
    }
  }
  if (!groupId) return { error: "Couldn't create the group. Please try again." };

  redirect(`/groups/${groupId}`);
}

export async function joinGroup(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const code = normalizeInviteCode(String(formData.get("code") ?? ""));
  if (!code) return { error: "Enter an invite code." };

  const group = await db.group.findUnique({ where: { inviteCode: code } });
  if (!group) return { error: "No group has that invite code." };

  const result = await db.$transaction(async (tx) => {
    const existing = await tx.membership.findUnique({
      where: { userId_groupId: { userId, groupId: group.id } },
    });
    if (existing) return "already-member";
    const count = await tx.membership.count({ where: { groupId: group.id } });
    if (count >= MAX_MEMBERS) return "full";
    await tx.membership.create({ data: { userId, groupId: group.id } });
    return "joined";
  });

  if (result === "full") {
    return { error: `${group.name} is full (${MAX_MEMBERS} members).` };
  }
  redirect(`/groups/${group.id}`);
}

export async function leaveGroup(groupId: string): Promise<void> {
  const userId = await requireUserId();
  await requireMembership(groupId, userId);

  await db.$transaction(async (tx) => {
    // Remove this person's data from the group so it no longer affects rankings.
    await tx.unavailableDate.deleteMany({ where: { groupId, userId } });
    await tx.monthResponse.deleteMany({ where: { userId, month: { groupId } } });
    await tx.membership.delete({ where: { userId_groupId: { userId, groupId } } });

    // Delete the group if it's now empty. The emptiness check is part of the
    // delete itself, and SQLite runs one writing transaction at a time, so
    // two last members leaving at once can't leave an empty group behind.
    await tx.group.deleteMany({ where: { id: groupId, members: { none: {} } } });
  });

  redirect("/");
}

// ---------- Months ----------

export async function openMonth(groupId: string, formData: FormData): Promise<ActionResult> {
  const userId = await requireUserId();
  await requireMembership(groupId, userId);

  const key = String(formData.get("month") ?? "");
  const allowed = upcomingMonths(todayInSingapore(), OPENABLE_MONTHS).map(toMonthKey);
  const ym = parseMonthKey(key);
  if (!ym || !allowed.includes(key)) {
    // A stale dropdown (e.g. the page was left open past the end of a month).
    // Refresh so the list shows the months that can be opened now.
    refresh();
    return { error: MONTH_NOT_OPENABLE_MESSAGE };
  }

  try {
    await db.planningMonth.create({
      data: { groupId, year: ym.year, month: ym.month, openedById: userId },
    });
  } catch (e) {
    // Someone else opened it first: just go there.
    if (!isUniqueViolation(e)) throw e;
  }

  redirect(`/groups/${groupId}/${key}`);
}

/** Loads an opened month after checking the user is a member of its group. */
async function requireOpenMonth(groupId: string, monthKey: string, userId: string) {
  await requireMembership(groupId, userId);
  const ym = parseMonthKey(monthKey);
  if (!ym) throw new Error("Invalid month.");
  const month = await db.planningMonth.findUnique({
    where: { groupId_year_month: { groupId, year: ym.year, month: ym.month } },
  });
  if (!month) throw new Error("That month hasn't been opened.");
  return { month, ym };
}

// ---------- Availability ----------

/** Result of an action the UI reports to the user (e.g. as a notification). */
export type ActionResult = { error?: string };

/**
 * Marks (or unmarks) some of the signed-in user's own dates as unavailable.
 * Takes the desired state rather than toggling, so repeated calls are safe.
 * Rejected while the user is marked done for the month.
 */
export async function setUnavailable(
  groupId: string,
  monthKey: string,
  dates: string[],
  unavailable: boolean,
): Promise<ActionResult> {
  const userId = await requireUserId();
  const { month, ym } = await requireOpenMonth(groupId, monthKey, userId);

  const unique = [...new Set(dates)];
  // Malformed requests can't come from the UI, so these throw.
  if (unique.length === 0 || unique.length > 31) throw new Error("Invalid dates.");
  if (!unique.every((d) => isDateInMonth(d, ym))) throw new Error("Date outside this month.");

  // Mistakes a user can actually make are returned for the UI to show.
  if (unique.some((d) => d < todayInSingapore())) {
    return { error: PAST_DATE_MESSAGE };
  }
  // The done-lock check runs in the same transaction as the write, so a
  // concurrent setDone(true) can't commit between them. SQLite runs
  // transactions one writer at a time, so the check sees the latest state.
  const locked = await db.$transaction(async (tx) => {
    const done = await tx.monthResponse.findUnique({
      where: { monthId_userId: { monthId: month.id, userId } },
    });
    if (done) return true;

    // Clear first, then re-add: idempotent, and avoids duplicates on SQLite
    // (which doesn't support createMany's skipDuplicates).
    await tx.unavailableDate.deleteMany({ where: { groupId, userId, date: { in: unique } } });
    if (unavailable) {
      await tx.unavailableDate.createMany({
        data: unique.map((date) => ({ groupId, userId, date })),
      });
    }
    return false;
  });
  if (locked) return { error: DONE_LOCKED_MESSAGE };

  refresh();
  return {};
}

/** "I'm done marking dates for this month" (or undo it). */
export async function setDone(groupId: string, monthKey: string, done: boolean): Promise<void> {
  const userId = await requireUserId();
  const { month } = await requireOpenMonth(groupId, monthKey, userId);

  if (done) {
    await db.monthResponse.upsert({
      where: { monthId_userId: { monthId: month.id, userId } },
      update: {},
      create: { monthId: month.id, userId },
    });
  } else {
    await db.monthResponse.deleteMany({ where: { monthId: month.id, userId } });
  }

  refresh();
}
