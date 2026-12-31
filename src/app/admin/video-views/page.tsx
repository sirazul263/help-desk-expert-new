import { redirect } from "next/navigation";
import RangeForm from "@/components/Dashboard/RangeForm";
import WorldMap from "@/components/Dashboard/WorldMap";
import { auth } from "@/lib/auth";
import {
  addDays,
  daysIn,
  named,
  rangeError,
  readyRanges,
  same,
  span,
  split,
  todayIn,
} from "@/lib/ranges";
import {
  ensureVideoTable,
  getGroups,
  getViews,
  Group,
  ViewCounts,
} from "@/lib/videoViews";

const PAGE = "/admin/video-views";
const COUNTS = [
  ["plays", "Plays"],
  ["half", "Watched half"],
  ["finished", "Watched to the end"],
  ["contact", "Went to Contact"],
  ["mobile", "On a phone"],
] as const;

const share = (n: number, of: number) =>
  of ? `${Math.round((n / of) * 100)}% of plays` : "No plays yet";

function Groups({ title, rows }: { title: string; rows: Group[] }) {
  return (
    <div className="ct-sheet wk-table">
      <table>
        <thead>
          <tr>
            <th>{title}</th>
            <th>Plays</th>
            <th>Went to Contact</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.code}>
              <td>{r.name}</td>
              <td>{r.plays}</td>
              <td>{r.contact}</td>
            </tr>
          ))}
          {!rows.length && (
            <tr>
              <td colSpan={3}>No plays yet</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default async function VideoViewsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") redirect("/login");
  const [{ from, to }] = await Promise.all([searchParams, ensureVideoTable()]);

  const today = todayIn(new Date());
  const last7 = { from: addDays(today, -6), to: today };
  const asked = { from: String(from ?? ""), to: String(to ?? "") };
  const range = rangeError(asked) ? last7 : asked;
  const { unit, parts } = split(range);
  const length = daysIn(range);
  const earlier = {
    from: addDays(range.from, -length),
    to: addDays(range.from, -1),
  };
  const [[now, before, ...rows], { countries, sources }] = await Promise.all([
    getViews([range, earlier, ...parts]),
    getGroups(range),
  ]);

  const choices = [
    ["Last 7 days", last7] as const,
    ["Today", { from: today, to: today }] as const,
    ...Object.entries(readyRanges(today)),
  ].map(([label, r]) => ({
    label,
    href: `${PAGE}?from=${r.from}&to=${r.to}`,
    current: same(range, r),
  }));
  const than =
    length === 1
      ? "the day before"
      : `in the ${length.toLocaleString("en")} days before`;
  const under = (key: keyof Omit<ViewCounts, "range">) =>
    key === "plays" ? `${before.plays} ${than}` : share(now[key], now.plays);

  return (
    <div className="adm-content ct-page">
      <h2 className="ct-title">Video views</h2>
      <RangeForm
        key={span(range)}
        page={PAGE}
        range={range}
        choices={choices}
      />
      <p className="ct-sub">{span(range)}</p>
      <dl className="wk-now">
        {COUNTS.map(([key, label]) => (
          <div key={key}>
            <dt>{label}</dt>
            <dd>{now[key]}</dd>
            <dd className="ct-sub">{under(key)}</dd>
          </div>
        ))}
      </dl>
      <WorldMap places={countries} />
      <div className="vv-groups">
        <Groups title="Country" rows={countries} />
        <Groups title="Came from" rows={sources} />
      </div>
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
        A play is counted when someone presses Play video on the website. Only
        what was really played counts as watched, not skipping ahead. The same
        person playing it on another visit is a new play. Your own plays are not
        counted while you are logged in as admin. The country is a good guess
        from the internet connection. Many email and phone apps do not say where
        someone came from, so those are under Direct.
      </p>
    </div>
  );
}
