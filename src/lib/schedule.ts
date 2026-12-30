export interface Plan {
  start: Date;
  perDay: number;
  /** Minutes between two emails. */
  gap: number;
  skipWeekends: boolean;
}

const isWeekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6;

/** When each of `count` emails goes out, in the time zone of this device. */
export function spread(count: number, plan: Plan): Date[] {
  const day = new Date(plan.start);
  const times: Date[] = [];
  while (times.length < count) {
    if (!plan.skipWeekends || !isWeekend(day)) {
      for (let i = 0; i < plan.perDay && times.length < count; i++) {
        times.push(new Date(day.getTime() + i * plan.gap * 60_000));
      }
    }
    // The same time on the next day, also when the clocks change.
    day.setDate(day.getDate() + 1);
  }
  return times;
}

const PLACES = [
  ["UK", "Europe/London"],
  ["New York and Toronto", "America/New_York"],
  ["Los Angeles", "America/Los_Angeles"],
];

/** The same moment where the clients are. */
export function clientClocks(at: Date): string {
  return PLACES.map(
    ([place, timeZone]) =>
      `${place} ${at.toLocaleDateString("en-GB", {
        timeZone,
        weekday: "short",
      })} ${fmtClock(at, timeZone)}`,
  ).join(", ");
}

/** Like "9:00 PM". */
export const fmtClock = (at: Date | string, timeZone?: string) =>
  new Date(at).toLocaleTimeString("en-US", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
  });

/** Like "05/01/2027", with the day first. */
export const fmtDate = (at: Date | string) =>
  new Date(at).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

/** Like "Tue 05/01/2027". */
export const fmtDay = (at: Date | string) =>
  `${new Date(at).toLocaleDateString("en-GB", { weekday: "short" })} ${fmtDate(at)}`;

export const fmtSchedule = (at: Date | string) =>
  `${fmtDay(at)}, ${fmtClock(at)}`;

/** The value a date and time box expects. */
export function toInput(at: Date): string {
  const local = new Date(at.getTime() - at.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

export interface WhenParts {
  /** As typed, DD/MM/YYYY. */
  date: string;
  /** As typed, like 9:00. */
  time: string;
  half: "AM" | "PM";
}

/** "2027-01-05T21:00" as the parts that are shown. */
export function splitWhen(value: string): WhenParts {
  const m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(value);
  if (!m) return { date: "", time: "", half: "PM" };
  const hour = Number(m[4]);
  return {
    date: `${m[3]}/${m[2]}/${m[1]}`,
    time: `${hour % 12 || 12}:${m[5]}`,
    half: hour < 12 ? "AM" : "PM",
  };
}

/** "05/01/2027" as "2027-01-05", or "" if there is no such day. */
export function joinDate(text: string): string {
  const d = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(text.trim());
  if (!d) return "";
  const iso = `${d[3]}-${d[2].padStart(2, "0")}-${d[1].padStart(2, "0")}`;
  const at = new Date(`${iso}T00:00:00Z`);
  // 31/02 would become a day in March.
  return !isNaN(at.getTime()) && at.toISOString().startsWith(iso) ? iso : "";
}

/** The other way round, or "" if there is no such date or time. */
export function joinWhen({ date, time, half }: WhenParts): string {
  const day = joinDate(date);
  const t = /^(\d{1,2})(?:[:.](\d\d))?$/.exec(time.trim());
  if (!day || !t) return "";
  const [hour, minute] = [Number(t[1]), Number(t[2] ?? 0)];
  if (hour < 1 || hour > 12 || minute > 59) return "";
  const hours = (hour % 12) + (half === "PM" ? 12 : 0);
  const two = (n: number) => String(n).padStart(2, "0");
  return `${day}T${two(hours)}:${two(minute)}`;
}

/** Tomorrow at 16:00, or Monday if tomorrow is in the weekend. */
export function nextAfternoon(): Date {
  const d = new Date();
  do d.setDate(d.getDate() + 1);
  while (isWeekend(d));
  d.setHours(16, 0, 0, 0);
  return d;
}
