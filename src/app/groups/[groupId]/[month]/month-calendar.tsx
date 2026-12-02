"use client";

import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { setDone, setUnavailable } from "@/app/actions";
import { useToast } from "@/components/toast";
import { primaryButton, secondaryButton } from "@/components/ui";
import { formatLongDate, rangeBetween, weekdayIndex } from "@/lib/dates";
import { DONE_LOCKED_MESSAGE, GENERIC_ERROR_MESSAGE } from "@/lib/messages";
import { datesInMonth } from "@/lib/ranking";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

type Props = {
  groupId: string;
  monthKey: string;
  year: number;
  month: number;
  today: string;
  /** The user tapped "done" for this month: their dates are locked. */
  done: boolean;
  myDates: string[];
  othersOut: Record<string, number>;
  holidays: Record<string, string>;
};

/** A mouse/pen drag in progress: from `start` to `current`, setting days to `unavailable`. */
type Drag = { start: string; current: string; unavailable: boolean };

type Change = { dates: string[]; unavailable: boolean };

export function MonthCalendar(props: Props) {
  const { groupId, monthKey, today, done: locked, othersOut, holidays } = props;
  const toast = useToast();
  const [, startTransition] = useTransition();
  // Show changes immediately; the server action then refreshes the real data.
  const [myDates, applyOptimistic] = useOptimistic(
    new Set(props.myDates),
    (current: Set<string>, change: Change) => {
      const next = new Set(current);
      for (const d of change.dates) {
        if (change.unavailable) next.add(d);
        else next.delete(d);
      }
      return next;
    },
  );

  const dates = datesInMonth(props.year, props.month);
  // Monday-first grid: blank cells before the 1st.
  const leadingBlanks = (weekdayIndex(dates[0]) + 6) % 7;

  const [drag, setDrag] = useState<Drag | null>(null);
  // Mirrors `drag` for the window listeners, which are registered once.
  const dragRef = useRef<Drag | null>(null);
  // The pointer type of the last press, so the click that follows a mouse
  // drag isn't counted as a second toggle.
  const lastPointerType = useRef("");

  function updateDrag(next: Drag | null) {
    dragRef.current = next;
    setDrag(next);
  }

  function apply(change: Change) {
    if (locked) {
      toast.show(DONE_LOCKED_MESSAGE);
      return;
    }
    // Only send the days whose state actually changes.
    const changed = change.dates.filter((d) => myDates.has(d) !== change.unavailable);
    if (changed.length === 0) return;
    startTransition(async () => {
      applyOptimistic({ dates: changed, unavailable: change.unavailable });
      // If the server rejects the change, the optimistic update is dropped when
      // the transition ends, so the calendar falls back to the saved dates.
      try {
        const result = await setUnavailable(groupId, monthKey, changed, change.unavailable);
        if (result.error) toast.show(result.error);
      } catch {
        toast.show(GENERIC_ERROR_MESSAGE);
      }
    });
  }

  // Latest version of the commit step for the window listener below.
  const commitDrag = useRef<(d: Drag) => void>(() => {});
  useEffect(() => {
    commitDrag.current = (d) =>
      apply({ dates: rangeBetween(dates, today, d.start, d.current), unavailable: d.unavailable });
  });

  // End the drag wherever the button is released, even outside the calendar.
  useEffect(() => {
    function onUp() {
      const d = dragRef.current;
      if (!d) return;
      updateDrag(null);
      commitDrag.current(d);
    }
    function onCancel() {
      updateDrag(null);
    }
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    return () => {
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
    };
  }, []);

  const preview = drag ? new Set(rangeBetween(dates, today, drag.start, drag.current)) : null;

  return (
    <div className="flex flex-col gap-2">
      {/* Live region, so screen readers hear when the dates lock or unlock. */}
      {/* `contents` so the empty region doesn't add a gap when unlocked. */}
      <div aria-live="polite" className="contents">
        {locked && (
          <p className="rounded-xl bg-zinc-100 px-3 py-2 text-sm dark:bg-zinc-900">
            🔒 You&apos;re done for this month, so your dates are locked. Tap{" "}
            <strong>&quot;Done ✓&quot;</strong> below to undo and make changes.
          </p>
        )}
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-zinc-500">
        {WEEKDAYS.map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>
      <div
        className={`grid select-none grid-cols-7 gap-1 ${locked ? "opacity-60" : ""}`}
        onPointerMove={(e) => {
          const d = dragRef.current;
          if (!d) return;
          // elementFromPoint also works if the browser captured the pointer
          // on the first day (e.g. pens).
          const cell = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-date]");
          const date = cell?.getAttribute("data-date");
          if (date && date !== d.current && date >= today) updateDrag({ ...d, current: date });
        }}
      >
        {Array.from({ length: leadingBlanks }, (_, i) => (
          <div key={`blank-${i}`} />
        ))}
        {dates.map((date) => {
          const day = Number(date.slice(8));
          const past = date < today;
          const inPreview = preview?.has(date) ?? false;
          // While dragging, days in the range show what they're about to become.
          const out = inPreview ? drag!.unavailable : myDates.has(date);
          const holiday = holidays[date];
          const others = othersOut[date] ?? 0;
          return (
            <button
              key={date}
              type="button"
              data-date={date}
              disabled={past}
              onPointerDown={(e) => {
                lastPointerType.current = e.pointerType;
                // Touch keeps tap-per-day so dragging can still scroll the page.
                if (past || e.pointerType === "touch" || e.button !== 0) return;
                e.preventDefault();
                if (locked) {
                  toast.show(DONE_LOCKED_MESSAGE);
                  return;
                }
                updateDrag({ start: date, current: date, unavailable: !myDates.has(date) });
              }}
              onClick={() => {
                // Mouse and pen presses were already handled by the drag.
                const pointer = lastPointerType.current;
                lastPointerType.current = "";
                if (pointer === "mouse" || pointer === "pen") return;
                apply({ dates: [date], unavailable: !myDates.has(date) });
              }}
              aria-pressed={myDates.has(date)}
              aria-disabled={locked || undefined}
              aria-label={`${formatLongDate(date)}${holiday ? `, ${holiday}` : ""}${
                myDates.has(date) ? ", you can't make it" : ""
              }${others ? `, ${others} others can't make it` : ""}`}
              title={holiday}
              className={[
                "relative flex aspect-square flex-col items-center justify-center rounded-lg border text-sm",
                past
                  ? "border-transparent text-zinc-300 dark:text-zinc-700"
                  : out
                    ? "border-red-500 bg-red-500 font-semibold text-white"
                    : "border-zinc-200 dark:border-zinc-800",
                !past && !locked && !out ? "hover:bg-zinc-100 dark:hover:bg-zinc-900" : "",
                // Locked days stay clickable so the user gets told why nothing happens.
                locked && !past ? "cursor-not-allowed" : "",
                inPreview ? "ring-2 ring-foreground ring-offset-1 ring-offset-background" : "",
              ].join(" ")}
            >
              <span className={holiday && !out && !past ? "text-amber-600" : undefined}>
                {day}
              </span>
              {others > 0 && !past && (
                <span
                  className={`text-[10px] leading-none ${out ? "text-red-100" : "text-zinc-500"}`}
                >
                  {others} out
                </span>
              )}
            </button>
          );
        })}
      </div>
      <p className="text-xs text-zinc-500">
        Tap the days you <strong>can&apos;t</strong> make, or click and drag to select a
        range. Red = you&apos;re out. <span className="text-amber-600">Orange numbers</span>{" "}
        are public holidays. &quot;2 out&quot; = two others can&apos;t make it.
      </p>
    </div>
  );
}

export function DoneButton({
  groupId,
  monthKey,
  done,
}: {
  groupId: string;
  monthKey: string;
  done: boolean;
}) {
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      className={done ? secondaryButton : primaryButton}
      onClick={() =>
        startTransition(async () => {
          try {
            await setDone(groupId, monthKey, !done);
          } catch {
            toast.show(GENERIC_ERROR_MESSAGE);
          }
        })
      }
    >
      {done ? "Done ✓ (tap to undo)" : "I'm done marking dates"}
    </button>
  );
}
