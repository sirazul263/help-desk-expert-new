/**
 * Turns a booking's "2027-01-05", "4:30 PM" and "UTC−05:00 – New York (EST)"
 * into an exact moment. Returns null if any part can't be read.
 */
export function appointmentStart(
  date: string,
  time: string,
  timezone: string,
): Date | null {
  const d = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const t = time.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  // The site writes the sign as −, + or ±.
  const z = timezone.match(/^UTC\s*([+\-−±])(\d{2}):(\d{2})/);
  if (!d || !t || !z) return null;

  const hour = (Number(t[1]) % 12) + (t[3].toUpperCase() === "PM" ? 12 : 0);
  const sign = z[1] === "-" || z[1] === "−" ? -1 : 1;
  const offset = sign * (Number(z[2]) * 60 + Number(z[3]));
  const utc = Date.UTC(
    Number(d[1]),
    Number(d[2]) - 1,
    Number(d[3]),
    hour,
    Number(t[2]) - offset,
  );
  return Number.isNaN(utc) ? null : new Date(utc);
}
