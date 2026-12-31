/** Two days like "2026-12-30", both counted. Days are those in Bangladesh. */
export interface Range {
  from: string;
  to: string;
}

const DAY = 24 * 60 * 60 * 1000;
// Bangladesh has no summer time.
const OFFSET = 6 * 60 * 60 * 1000;
const MAX_DAYS = 3 * 366;

/** Days since 1970, or NaN if there is no such day. */
const toNumber = (day: string) => {
  if (!/^\d{4}-\d\d-\d\d$/.test(day)) return NaN;
  const ms = Date.parse(`${day}T00:00:00Z`);
  // 2026-02-31 would become a day in March.
  return isNaN(ms) || new Date(ms).toISOString().slice(0, 10) !== day
    ? NaN
    : ms / DAY;
};
const toDay = (n: number) => new Date(n * DAY).toISOString().slice(0, 10);

export const daysIn = (r: Range) => toNumber(r.to) - toNumber(r.from) + 1;

export const addDays = (day: string, n: number) => toDay(toNumber(day) + n);

/** When the first day starts and when the last one is over. */
export const bounds = (r: Range) => ({
  start: new Date(toNumber(r.from) * DAY - OFFSET),
  end: new Date((toNumber(r.to) + 1) * DAY - OFFSET),
});

export const todayIn = (now: Date) =>
  new Date(now.getTime() + OFFSET).toISOString().slice(0, 10);

/** Weeks run from Monday to Sunday. */
export const mondayOf = (day: string) =>
  addDays(day, -((new Date(toNumber(day) * DAY).getUTCDay() + 6) % 7));

/** What is wrong with these days, or "". */
export function rangeError(r: Range): string {
  if (isNaN(toNumber(r.from)) || isNaN(toNumber(r.to)))
    return "Write both dates as DD/MM/YYYY.";
  if (daysIn(r) < 1) return "The first date is after the last one.";
  if (daysIn(r) > MAX_DAYS) return "Choose at most 3 years.";
  return "";
}

/** The periods that are one press away. */
export function readyRanges(today: string) {
  const monday = mondayOf(today);
  const monthStart = `${today.slice(0, 7)}-01`;
  const lastMonthEnd = addDays(monthStart, -1);
  return {
    "Last week": { from: addDays(monday, -7), to: addDays(monday, -1) },
    "Last 30 days": { from: addDays(today, -29), to: today },
    "This month": { from: monthStart, to: today },
    "Last month": { from: `${lastMonthEnd.slice(0, 7)}-01`, to: lastMonthEnd },
  };
}

/** Cuts it up in days, weeks or months, whichever is short enough to read. */
export function split(r: Range): {
  unit: "Day" | "Week" | "Month";
  parts: Range[];
} {
  const days = daysIn(r);
  const unit = days <= 31 ? "Day" : days <= 183 ? "Week" : "Month";
  const parts: Range[] = [];
  for (let from = r.from; toNumber(from) <= toNumber(r.to);) {
    const last =
      unit === "Day"
        ? from
        : unit === "Week"
          ? addDays(mondayOf(from), 6)
          : addDays(
              `${addDays(`${from.slice(0, 7)}-28`, 4).slice(0, 7)}-01`,
              -1,
            );
    const to = toNumber(last) > toNumber(r.to) ? r.to : last;
    parts.push({ from, to });
    from = addDays(to, 1);
  }
  return { unit, parts: parts.reverse() };
}

const day = (date: string) => date.split("-").reverse().join("/");
export const named = (date: string, how: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    ...how,
    timeZone: "UTC",
  });

/** The days as they are shown, like "Mon 28/12/2026". */
export const span = (r: Range) =>
  r.from === r.to
    ? `${named(r.from, { weekday: "short" })} ${day(r.from)}`
    : `${day(r.from)} to ${day(r.to)}`;
export const same = (a: Range, b: Range) => a.from === b.from && a.to === b.to;
