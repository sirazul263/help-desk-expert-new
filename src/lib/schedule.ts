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
      `${place} ${at.toLocaleString("en-GB", {
        timeZone,
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
      })}`,
  ).join(", ");
}

export const fmtSchedule = (at: Date | string) =>
  new Date(at).toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

/** The value a date and time box expects. */
export function toInput(at: Date): string {
  const local = new Date(at.getTime() - at.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

/** Tomorrow at 16:00, or Monday if tomorrow is in the weekend. */
export function nextAfternoon(): Date {
  const d = new Date();
  do d.setDate(d.getDate() + 1);
  while (isWeekend(d));
  d.setHours(16, 0, 0, 0);
  return d;
}
