import "server-only";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { isPublicHoliday } from "@/lib/sg-holidays";
import { rankDates } from "@/lib/ranking";
import { todayInSingapore, toMonthKey, type YearMonth } from "@/lib/dates";

// Data access layer. Every read checks that the user is a member of the group,
// so pages and actions can't leak another group's data.

/** Throws notFound() unless the user belongs to the group. */
export async function requireMembership(groupId: string, userId: string) {
  const membership = await db.membership.findUnique({
    where: { userId_groupId: { userId, groupId } },
  });
  if (!membership) notFound();
}

export async function getMyGroups(userId: string) {
  return db.group.findMany({
    where: { members: { some: { userId } } },
    select: { id: true, name: true, _count: { select: { members: true } } },
    orderBy: { createdAt: "asc" },
  });
}

export async function getGroupDetail(groupId: string, userId: string) {
  await requireMembership(groupId, userId);

  const group = await db.group.findUnique({
    where: { id: groupId },
    select: {
      id: true,
      name: true,
      inviteCode: true,
      members: {
        select: { user: { select: { id: true, name: true } } },
        orderBy: { joinedAt: "asc" },
      },
      months: {
        select: { id: true, year: true, month: true, responses: { select: { userId: true } } },
        orderBy: [{ year: "asc" }, { month: "asc" }],
      },
    },
  });
  // Deleted after the membership check (e.g. its last member just left).
  if (!group) notFound();

  const memberIds = new Set(group.members.map((m) => m.user.id));
  return {
    id: group.id,
    name: group.name,
    inviteCode: group.inviteCode,
    members: group.members.map((m) => ({
      id: m.user.id,
      name: displayName(m.user),
    })),
    months: group.months.map((m) => ({
      id: m.id,
      year: m.year,
      month: m.month,
      // Only count responses from people who are still members.
      doneCount: m.responses.filter((r) => memberIds.has(r.userId)).length,
    })),
  };
}

export async function getMonthView(groupId: string, ym: YearMonth, userId: string) {
  await requireMembership(groupId, userId);

  const month = await db.planningMonth.findUnique({
    where: { groupId_year_month: { groupId, year: ym.year, month: ym.month } },
    select: { id: true, responses: { select: { userId: true } } },
  });
  if (!month) notFound();

  const [group, unavailable] = await Promise.all([
    db.group.findUnique({
      where: { id: groupId },
      select: {
        name: true,
        members: {
          select: { user: { select: { id: true, name: true } } },
          orderBy: { joinedAt: "asc" },
        },
      },
    }),
    db.unavailableDate.findMany({
      where: { groupId, date: { startsWith: `${toMonthKey(ym)}-` } },
      select: { userId: true, date: true },
    }),
  ]);
  // Deleted after the membership check (e.g. its last member just left).
  if (!group) notFound();

  const members = group.members.map((m) => ({ id: m.user.id, name: displayName(m.user) }));
  const memberIds = new Set(members.map((m) => m.id));
  const doneIds = new Set(
    month.responses.map((r) => r.userId).filter((id) => memberIds.has(id)),
  );
  const memberUnavailable = unavailable.filter((u) => memberIds.has(u.userId));
  const today = todayInSingapore();

  return {
    monthId: month.id,
    groupName: group.name,
    today,
    members,
    doneIds: [...doneIds],
    myDone: doneIds.has(userId),
    myDates: memberUnavailable.filter((u) => u.userId === userId).map((u) => u.date),
    // Per date, how many *other* members marked it (shown as a hint on the calendar).
    othersOut: countBy(
      memberUnavailable.filter((u) => u.userId !== userId).map((u) => u.date),
    ),
    ranked: rankDates({
      ...ym,
      respondedUserIds: [...doneIds],
      unavailable: memberUnavailable,
      isHoliday: isPublicHoliday,
      today,
    }),
  };
}

// Never falls back to the email address: other members shouldn't see it.
function displayName(user: { name: string | null }) {
  return user.name?.trim() || "Unnamed member";
}

function countBy(values: string[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const v of values) counts[v] = (counts[v] ?? 0) + 1;
  return counts;
}
