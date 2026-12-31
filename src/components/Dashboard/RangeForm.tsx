"use client";

import { FormEvent, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import DateBox from "@/components/Dashboard/DateBox";
import { joinDate } from "@/lib/schedule";
import { Range, rangeError } from "@/lib/ranges";

const shown = (date: string) => date.split("-").reverse().join("/");

/** Chooses the days that are counted. They are kept in the address. */
export default function RangeForm({
  page,
  range,
  choices,
}: {
  page: string;
  range: Range;
  choices: { label: string; href: string; current: boolean }[];
}) {
  const [from, setFrom] = useState(shown(range.from));
  const [to, setTo] = useState(shown(range.to));
  const [error, setError] = useState("");
  const [loading, startLoading] = useTransition();
  const router = useRouter();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next = { from: joinDate(from), to: joinDate(to) };
    const wrong = rangeError(next);
    setError(wrong);
    if (wrong) return;
    startLoading(() => router.push(`${page}?from=${next.from}&to=${next.to}`));
  };

  return (
    <div className="wk-range">
      <div className="wk-choices" role="group" aria-label="Period">
        {choices.map((c) => (
          <Link
            key={c.label}
            href={c.href}
            className="ct-filter"
            aria-current={c.current ? "true" : undefined}
          >
            {c.label}
          </Link>
        ))}
      </div>
      <form className="wk-dates" onSubmit={submit} noValidate>
        <div>
          <label className="ct-label" htmlFor="wk-from">
            From
          </label>
          <DateBox
            id="wk-from"
            label="From"
            text={from}
            onText={(text) => {
              setFrom(text);
              setError("");
            }}
          />
        </div>
        <div>
          <label className="ct-label" htmlFor="wk-to">
            To
          </label>
          <DateBox
            id="wk-to"
            label="To"
            text={to}
            onText={(text) => {
              setTo(text);
              setError("");
            }}
          />
        </div>
        <button type="submit" className="ct-btn ct-dark" disabled={loading}>
          {loading ? "Loading…" : "Show"}
        </button>
      </form>
      <p className="ct-error" role="alert">
        {error}
      </p>
    </div>
  );
}
