import Link from "next/link";
import { Suspense } from "react";
import { openMonth } from "@/app/actions";
import { requireUserId } from "@/auth";
import { card, input, muted, primaryButton } from "@/components/ui";
import { formatMonth, todayInSingapore, toMonthKey, upcomingMonths } from "@/lib/dates";
import { getGroupDetail } from "@/lib/groups";
import { MAX_MEMBERS, OPENABLE_MONTHS } from "@/lib/limits";
import { CopyInviteButton, LeaveGroupButton } from "./group-controls";

export default function GroupPage({ params }: PageProps<"/groups/[groupId]">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-4 py-10">
      <Link href="/" className={muted}>
        ← All groups
      </Link>
      <Suspense fallback={<p className={muted}>Loading…</p>}>
        <GroupContent params={params} />
      </Suspense>
    </main>
  );
}

async function GroupContent({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;
  const userId = await requireUserId();
  const group = await getGroupDetail(groupId, userId);

  const opened = new Set(group.months.map(toMonthKey));
  const openable = upcomingMonths(todayInSingapore(), OPENABLE_MONTHS).filter(
    (ym) => !opened.has(toMonthKey(ym)),
  );

  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight">{group.name}</h1>
        <p className={muted}>
          {group.members.length}/{MAX_MEMBERS} members
        </p>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Months</h2>
        {group.months.length === 0 ? (
          <p className={muted}>No months open yet. Open one to start planning.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {group.months.map((m) => (
              <li key={m.id}>
                <Link
                  href={`/groups/${group.id}/${toMonthKey(m)}`}
                  className={`${card} flex items-center justify-between hover:bg-zinc-50 dark:hover:bg-zinc-900`}
                >
                  <span className="font-medium">{formatMonth(m)}</span>
                  <span className={muted}>
                    {m.doneCount}/{group.members.length} done
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {openable.length > 0 && (
          <form action={openMonth.bind(null, group.id)} className="flex gap-2">
            <label htmlFor="month" className="sr-only">
              Month to open
            </label>
            <select id="month" name="month" className={input}>
              {openable.map((ym) => (
                <option key={toMonthKey(ym)} value={toMonthKey(ym)}>
                  {formatMonth(ym)}
                </option>
              ))}
            </select>
            <button type="submit" className={`${primaryButton} shrink-0`}>
              Open month
            </button>
          </form>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Invite friends</h2>
        <p className={muted}>Send this code to your group chat. Anyone with it can join.</p>
        <div className="flex items-center gap-3">
          <code className="rounded-xl bg-zinc-100 px-4 py-2 font-mono text-2xl tracking-widest dark:bg-zinc-900">
            {group.inviteCode}
          </code>
          <CopyInviteButton code={group.inviteCode} />
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Members</h2>
        <ul className="flex flex-col gap-1">
          {group.members.map((member) => (
            <li key={member.id}>
              {member.name}
              {member.id === userId && <span className={muted}> (you)</span>}
            </li>
          ))}
        </ul>
      </section>

      <LeaveGroupButton groupId={group.id} groupName={group.name} />
    </>
  );
}
