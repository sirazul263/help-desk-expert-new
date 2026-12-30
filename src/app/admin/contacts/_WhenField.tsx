"use client";

import { useRef, useState } from "react";
import { CalendarDays } from "lucide-react";
import { clientClocks, joinWhen, splitWhen } from "@/lib/schedule";

/**
 * A date as DD/MM/YYYY and a time with AM or PM, the same in every browser.
 * The browser's own box follows its language, and puts the month first in
 * American English. `value` is like "2027-01-05T21:00", or "" while the date
 * or time is not complete.
 */
export default function WhenField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [parts, setParts] = useState(() => splitWhen(value));
  const picker = useRef<HTMLInputElement>(null);

  const change = (next: Partial<typeof parts>) => {
    const all = { ...parts, ...next };
    setParts(all);
    onChange(joinWhen(all));
  };

  const typeDate = (text: string) => {
    // Adds the slashes while the numbers are typed.
    const typing = text.length > parts.date.length;
    change({
      date: typing && /^(\d\d|\d\d\/\d\d)$/.test(text) ? `${text}/` : text,
    });
  };

  return (
    <fieldset
      className="ct-when-field"
      onKeyDown={(e) => {
        // Enter in a box would send the email that is being scheduled.
        if (e.key === "Enter" && e.target instanceof HTMLInputElement)
          e.preventDefault();
      }}
    >
      <legend className="ct-label">{label}</legend>
      <div className="ct-when-row">
        <span className="ct-when-date">
          <input
            id={id}
            className="ct-input"
            aria-label="Date, day first"
            inputMode="numeric"
            autoComplete="off"
            placeholder="DD/MM/YYYY"
            maxLength={10}
            value={parts.date}
            onChange={(e) => typeDate(e.target.value)}
          />
          <button
            type="button"
            className="ct-btn"
            aria-label="Choose from a calendar"
            onClick={() => picker.current?.showPicker()}
          >
            <CalendarDays size={18} aria-hidden="true" />
          </button>
          <input
            ref={picker}
            type="date"
            className="ct-when-picker"
            tabIndex={-1}
            aria-hidden="true"
            value={value.slice(0, 10)}
            onChange={(e) => {
              if (!e.target.value) return;
              change({ date: e.target.value.split("-").reverse().join("/") });
            }}
          />
        </span>
        <span className="ct-when-clock">
          {" "}
          <input
            className="ct-input ct-when-time"
            aria-label="Time"
            autoComplete="off"
            placeholder="9:00"
            maxLength={5}
            value={parts.time}
            onChange={(e) => change({ time: e.target.value })}
          />
          <select
            className="ct-input ct-when-half"
            aria-label="AM or PM"
            value={parts.half}
            onChange={(e) => change({ half: e.target.value as "AM" | "PM" })}
          >
            <option>AM</option>
            <option>PM</option>
          </select>
        </span>
      </div>
      {value ? (
        <p className="ct-sub">
          <b>
            {new Date(value).toLocaleDateString("en-GB", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </b>
          <br />
          {clientClocks(new Date(value))}
        </p>
      ) : (
        <p className="ct-sub">
          Write the date as DD/MM/YYYY and the time from 1:00 to 12:59.
        </p>
      )}
    </fieldset>
  );
}
