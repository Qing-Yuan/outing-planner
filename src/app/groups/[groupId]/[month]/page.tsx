import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireUserId } from "@/auth";
import { card, muted } from "@/components/ui";
import { formatDate, formatMonth, parseMonthKey } from "@/lib/dates";
import { getMonthView } from "@/lib/groups";
import { SG_PUBLIC_HOLIDAYS } from "@/lib/sg-holidays";
import { DoneButton, MonthCalendar } from "./month-calendar";

const TOP_DATES = 5;

export default function MonthPage({ params }: PageProps<"/groups/[groupId]/[month]">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-4 py-10">
      <Suspense fallback={<p className={muted}>Loading…</p>}>
        <MonthContent params={params} />
      </Suspense>
    </main>
  );
}

async function MonthContent({
  params,
}: {
  params: Promise<{ groupId: string; month: string }>;
}) {
  const { groupId, month: monthKey } = await params;
  const ym = parseMonthKey(monthKey);
  if (!ym) notFound();

  const userId = await requireUserId();
  const view = await getMonthView(groupId, ym, userId);

  const nameOf = new Map(view.members.map((m) => [m.id, m.name]));
  const done = new Set(view.doneIds);
  const waiting = view.members.filter((m) => !done.has(m.id));
  const topDates = view.ranked.slice(0, TOP_DATES);

  // Only pass this month's holidays to the client.
  const holidays = Object.fromEntries(
    Object.entries(SG_PUBLIC_HOLIDAYS).filter(([date]) => date.startsWith(`${monthKey}-`)),
  );

  return (
    <>
      <Link href={`/groups/${groupId}`} className={muted}>
        ← {view.groupName}
      </Link>

      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight">{formatMonth(ym)}</h1>
        <p className={muted}>
          {view.doneIds.length}/{view.members.length} done
          {waiting.length > 0 && <> · waiting on {waiting.map((m) => m.name).join(", ")}</>}
        </p>
      </header>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Your availability</h2>
        <MonthCalendar
          groupId={groupId}
          monthKey={monthKey}
          year={ym.year}
          month={ym.month}
          today={view.today}
          done={view.myDone}
          myDates={view.myDates}
          othersOut={view.othersOut}
          holidays={holidays}
        />
        <DoneButton groupId={groupId} monthKey={monthKey} done={view.myDone} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Best dates</h2>
        {view.doneIds.length === 0 ? (
          <p className={muted}>
            Recommendations appear once someone taps &quot;I&apos;m done&quot;.
          </p>
        ) : topDates.length === 0 ? (
          <p className={muted}>There are no dates left in this month.</p>
        ) : (
          <>
            <p className={muted}>
              {view.doneIds.length === 1
                ? "Based on the 1 member who is done."
                : `Based on the ${view.doneIds.length} members who are done.`}{" "}
              Tap a date to see who can&apos;t make it.
            </p>
            <ol className="flex flex-col gap-2">
              {topDates.map((d, i) => (
                <li key={d.date}>
                  <details className={card}>
                    <summary className="flex cursor-pointer items-center justify-between gap-2">
                      <span>
                        <span className="text-zinc-500">{i + 1}.</span>{" "}
                        <strong>{formatDate(d.date)}</strong>
                        {d.isHoliday && (
                          <span className="ml-2 text-xs text-amber-600">
                            {SG_PUBLIC_HOLIDAYS[d.date]}
                          </span>
                        )}
                      </span>
                      <span className={muted}>
                        {d.freeCount}/{view.doneIds.length} free
                      </span>
                    </summary>
                    <p className={`${muted} mt-2`}>
                      {d.unavailableUserIds.length === 0
                        ? "Everyone who's done can make it."
                        : `Can't make it: ${d.unavailableUserIds
                            .map((id) => nameOf.get(id))
                            .join(", ")}`}
                    </p>
                  </details>
                </li>
              ))}
            </ol>
          </>
        )}
      </section>
    </>
  );
}
