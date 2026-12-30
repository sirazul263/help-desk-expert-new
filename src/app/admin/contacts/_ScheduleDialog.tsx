"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import {
  clientClocks,
  fmtSchedule,
  nextAfternoon,
  spread,
  toInput,
} from "@/lib/schedule";

/** Spreads the drafts of the chosen contacts over the coming days. */
export default function ScheduleDialog({
  ids,
  onClose,
  onDone,
}: {
  ids: string[];
  onClose: () => void;
  onDone: (scheduled: number) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [start, setStart] = useState(() => toInput(nextAfternoon()));
  const [perDay, setPerDay] = useState("15");
  const [gap, setGap] = useState("10");
  const [skipWeekends, setSkipWeekends] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const plan = {
    start: new Date(start),
    perDay: Number(perDay),
    gap: Number(gap),
    skipWeekends,
  };
  const valid =
    !isNaN(plan.start.getTime()) &&
    Number.isInteger(plan.perDay) &&
    plan.perDay >= 1 &&
    plan.perDay <= 100 &&
    Number.isInteger(plan.gap) &&
    plan.gap >= 1 &&
    plan.gap <= 240;
  const times = valid ? spread(ids.length, plan) : [];
  const days = new Map<string, Date[]>();
  for (const t of times) {
    const day = fmtSchedule(t).replace(/,? \d\d:\d\d$/, "");
    days.set(day, [...(days.get(day) ?? []), t]);
  }

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!valid) {
      setError("Fill in a start, up to 100 a day, and 1 to 240 minutes.");
      return;
    }
    if (times[0].getTime() < new Date().getTime()) {
      setError("The start has already passed. Choose a later time.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/contacts/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: ids.map((id, i) => ({ id, at: times[i].toISOString() })),
        }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "That was not saved. Try again.");
      else onDone(data.scheduled);
    } catch {
      setError("Connection problem. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="cs-dialog ct-dialog"
      aria-labelledby="ct-schedule-title"
      onClose={onClose}
    >
      <form onSubmit={save} noValidate>
        <h3 id="ct-schedule-title" className="ct-h3">
          Schedule {ids.length} {ids.length === 1 ? "email" : "emails"}
        </h3>
        <label className="ct-label" htmlFor="ct-start">
          Start, in your time
        </label>
        <input
          id="ct-start"
          type="datetime-local"
          className="ct-input"
          value={start}
          onChange={(e) => {
            setStart(e.target.value);
            setError("");
          }}
        />
        {valid && <p className="ct-sub">{clientClocks(plan.start)}</p>}
        <div className="ct-map">
          <label>
            <span>Emails a day</span>
            <input
              type="number"
              min={1}
              max={100}
              className="ct-input"
              value={perDay}
              onChange={(e) => {
                setPerDay(e.target.value);
                setError("");
              }}
            />
          </label>
          <label>
            <span>Minutes between emails</span>
            <input
              type="number"
              min={1}
              max={240}
              className="ct-input"
              value={gap}
              onChange={(e) => {
                setGap(e.target.value);
                setError("");
              }}
            />
          </label>
        </div>
        <label className="ct-check">
          <input
            type="checkbox"
            checked={skipWeekends}
            onChange={(e) => setSkipWeekends(e.target.checked)}
          />
          Skip Saturday and Sunday
        </label>
        {times.length > 0 && (
          <ul className="ct-counts ct-days" aria-label="Plan">
            {[...days].slice(0, 8).map(([day, list]) => (
              <li key={day}>
                <b>{list.length}</b> {day}, {fmtSchedule(list[0]).slice(-5)}
                {list.length > 1 &&
                  ` to ${fmtSchedule(list[list.length - 1]).slice(-5)}`}
              </li>
            ))}
            {days.size > 8 && (
              <li>
                <b>…</b> and {days.size - 8} more days, until{" "}
                {fmtSchedule(times[times.length - 1])}
              </li>
            )}
          </ul>
        )}
        <p className="ct-sub">
          Emails can go out up to 20 minutes later than planned. Anyone who
          replies first is taken off the schedule.
        </p>
        <p className="ct-error" role="alert">
          {error}
        </p>
        <div className="ct-actions ct-end">
          <button
            type="button"
            className="ct-btn"
            disabled={busy}
            onClick={() => dialogRef.current?.close()}
          >
            Close
          </button>
          <button type="submit" className="ct-btn ct-main" disabled={busy}>
            {busy ? "Saving…" : `Schedule ${ids.length}`}
          </button>
        </div>
      </form>
    </dialog>
  );
}
