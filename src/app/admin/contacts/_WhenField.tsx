"use client";

import { useState } from "react";
import DateBox from "@/components/Dashboard/DateBox";
import { clientClocks, joinWhen, splitWhen } from "@/lib/schedule";

/**
 * A date as DD/MM/YYYY and a time with AM or PM. `value` is like
 * "2027-01-05T21:00", or "" while the date or time is not complete.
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

  const change = (next: Partial<typeof parts>) => {
    const all = { ...parts, ...next };
    setParts(all);
    onChange(joinWhen(all));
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
        <DateBox
          id={id}
          label="Date"
          text={parts.date}
          onText={(date) => change({ date })}
        />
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
