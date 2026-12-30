import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { ensureContactTables } from "@/lib/contacts";
import { getWeeks, Week } from "@/lib/weekly";

const COUNTS = [
  ["emails", "Emails sent"],
  ["undelivered", "Undelivered"],
  ["replies", "People who replied"],
  ["calls", "Calls booked"],
  ["deals", "Deals done"],
] as const;

const day = (at: Date) =>
  at.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Dhaka",
  });

const span = (w: Week) =>
  `${day(w.start)} to ${day(new Date(w.start.getTime() + 6.5 * 86_400_000))}`;

export default async function WeeklyPage() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") redirect("/login");
  await ensureContactTables();
  const weeks = await getWeeks();
  const [now, before] = weeks;

  return (
    <div className="adm-content ct-page">
      <h2 className="ct-title">Weekly results</h2>
      <p className="ct-sub">This week, {span(now)}</p>
      <dl className="wk-now">
        {COUNTS.map(([key, label]) => (
          <div key={key}>
            <dt>{label}</dt>
            <dd>{now[key]}</dd>
            <dd className="ct-sub">{before[key]} last week</dd>
          </div>
        ))}
      </dl>
      <div className="ct-sheet wk-table">
        <table>
          <thead>
            <tr>
              <th>Week</th>
              {COUNTS.map(([key, label]) => (
                <th key={key}>{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((w) => (
              <tr key={w.start.getTime()}>
                <td>{span(w)}</td>
                {COUNTS.map(([key]) => (
                  <td key={key}>{w[key]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="ct-sub wk-note">
        Emails and replies are the ones with people in Contacts. Calls are all
        bookings on the website. A deal is counted when you choose Deal done or
        make an invoice for a contact.
      </p>
    </div>
  );
}
