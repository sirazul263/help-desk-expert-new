"use client";

import { useRef } from "react";
import { CalendarDays } from "lucide-react";
import { joinDate } from "@/lib/schedule";

/**
 * A date as DD/MM/YYYY, the same in every browser. The browser's own box
 * follows its language, and puts the month first in American English.
 */
export default function DateBox({
  id,
  label,
  text,
  onText,
}: {
  id: string;
  label: string;
  /** As typed. `joinDate` turns it into "2027-01-05". */
  text: string;
  onText: (text: string) => void;
}) {
  const picker = useRef<HTMLInputElement>(null);

  return (
    <span className="ct-when-date">
      <input
        id={id}
        className="ct-input"
        aria-label={label}
        inputMode="numeric"
        autoComplete="off"
        placeholder="DD/MM/YYYY"
        maxLength={10}
        value={text}
        onChange={(e) => {
          // Adds the slashes while the numbers are typed.
          const next = e.target.value;
          const typing = next.length > text.length;
          onText(
            typing && /^(\d\d|\d\d\/\d\d)$/.test(next) ? `${next}/` : next,
          );
        }}
      />
      <button
        type="button"
        className="ct-btn"
        aria-label={`${label}: choose from a calendar`}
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
        value={joinDate(text)}
        onChange={(e) => {
          if (e.target.value)
            onText(e.target.value.split("-").reverse().join("/"));
        }}
      />
    </span>
  );
}
