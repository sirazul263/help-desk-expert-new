import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { ensureContactTables } from "@/lib/contacts";
import {
  addDays,
  daysIn,
  mondayOf,
  Range,
  rangeError,
  readyRanges,
  split,
  todayIn,
} from "@/lib/ranges";
import { getResults } from "@/lib/weekly";
import RangeForm from "./_RangeForm";

const COUNTS = [
  ["emails", "Emails sent"],
  ["undelivered", "Undelivered"],
  ["replies", "People who replied"],
  ["calls", "Calls booked"],
  ["deals", "Deals done"],
] as const;

const WEEKS = 8;

const day = (date: string) => date.split("-").reverse().join("/");
const named = (date: string, how: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    ...how,
    timeZone: "UTC",
  });
const span = (r: Range) =>
  r.from === r.to
    ? `${named(r.from, { weekday: "short" })} ${day(r.from)}`
    : `${day(r.from)} to ${day(r.to)}`;
const same = (a: Range, b: Range) => a.from === b.from && a.to === b.to;

export default async function WeeklyPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") redirect("/login");
  const [{ from, to }] = await Promise.all([
    searchParams,
    ensureContactTables(),
  ]);

  const today = todayIn(new Date());
  const monday = mondayOf(today);
  const thisWeek = { from: monday, to: addDays(monday, 6) };
  const asked = { from: String(from ?? ""), to: String(to ?? "") };
  const chosen = rangeError(asked) ? null : asked;

  // Without a choice: this week, with the weeks before it below.
  const range = chosen ?? thisWeek;
  const { unit, parts } = chosen
    ? split(chosen)
    : {
        unit: "Week",
        parts: Array.from({ length: WEEKS }, (_, i) => ({
          from: addDays(monday, -7 * i),
          to: addDays(monday, 6 - 7 * i),
        })),
      };
  const length = daysIn(range);
  const earlier = {
    from: addDays(range.from, -length),
    to: addDays(range.from, -1),
  };
  const [now, before, ...rows] = await getResults([range, earlier, ...parts]);

  const ready = Object.entries(readyRanges(today));
  const choices = [
    { label: "This week", href: "/admin/weekly", current: !chosen },
    ...ready.map(([label, r]) => ({
      label,
      href: `/admin/weekly?from=${r.from}&to=${r.to}`,
      current: Boolean(chosen && same(chosen, r)),
    })),
  ];
  const than = !chosen
    ? "last week"
    : length === 1
      ? "the day before"
      : `in the ${length.toLocaleString("en")} days before`;

  return (
    <div className="adm-content ct-page">
      <h2 className="ct-title">Weekly results</h2>
      <RangeForm key={span(range)} range={range} choices={choices} />
      <p className="ct-sub">
        {chosen ? "" : "This week, "}
        {span(range)}
      </p>
      <dl className="wk-now">
        {COUNTS.map(([key, label]) => (
          <div key={key}>
            <dt>{label}</dt>
            <dd>{now[key]}</dd>
            <dd className="ct-sub">
              {before[key]} {than}
            </dd>
          </div>
        ))}
      </dl>
      <div className="ct-sheet wk-table">
        <table>
          <thead>
            <tr>
              <th>{unit}</th>
              {COUNTS.map(([key, label]) => (
                <th key={key}>{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.range.from}>
                <td>
                  {unit === "Month"
                    ? named(r.range.from, { month: "long", year: "numeric" })
                    : span(r.range)}
                </td>
                {COUNTS.map(([key]) => (
                  <td key={key}>{r[key]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="ct-sub wk-note">
        Emails and replies are the ones with people in Contacts. Someone who
        replies on several days is counted once in the total. Calls are all
        bookings on the website. A deal is counted when you choose Deal done or
        make an invoice for a contact.
      </p>
    </div>
  );
}
