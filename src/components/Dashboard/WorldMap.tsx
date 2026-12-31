"use client";

import { PointerEvent, useState } from "react";
import { DOTS, MAP_HEIGHT, MAP_WIDTH, SHAPES } from "@/lib/worldMap";

const SHADES = 5;

export interface Place {
  code: string;
  name: string;
  plays: number;
  contact: number;
}

/** Up to five groups of whole numbers, the last one ending at the highest. */
function groupsUpTo(most: number) {
  const n = Math.min(SHADES, most);
  const ends = Array.from({ length: n }, (_, i) =>
    Math.round((most * (i + 1)) / n),
  );
  return ends.map((to, i) => ({ from: i ? ends[i - 1] + 1 : 1, to }));
}

/** The world, darker where the video was played more. The same numbers are in the table. */
export default function WorldMap({ places }: { places: Place[] }) {
  const [tip, setTip] = useState<{ code: string; x: number; y: number }>();
  // Plays from a country that is not known are only in the table.
  const known = places.filter((p) => p.code);
  const here = new Map(known.map((p) => [p.code, p]));
  const groups = groupsUpTo(Math.max(0, ...known.map((p) => p.plays)));
  // With few groups, use the darker end too, so one country still stands out.
  const shade = (plays: number) => {
    const i = groups.findIndex((g) => plays <= g.to);
    return groups.length === 1
      ? 4
      : 1 + Math.round((i * (SHADES - 1)) / (groups.length - 1));
  };
  const look = (code: string) => {
    const p = here.get(code);
    return `vv-land ${p ? `vv-shade-${shade(p.plays)}` : ""}`;
  };

  const point = (e: PointerEvent<HTMLElement>) => {
    const code = (e.target as Element).getAttribute("data-code");
    if (!code || !here.has(code)) return setTip(undefined);
    const box = e.currentTarget.getBoundingClientRect();
    setTip({ code, x: e.clientX - box.left, y: e.clientY - box.top });
  };
  const shown = tip && here.get(tip.code);

  return (
    <figure className="vv-map">
      <figcaption className="vv-map-title">Plays by country</figcaption>
      <div
        className="vv-map-box"
        onPointerMove={point}
        onPointerDown={point}
        onPointerLeave={() => setTip(undefined)}
      >
        <svg
          viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
          role="img"
          aria-label="World map of video plays. The table below has the same numbers."
        >
          {Object.entries(SHAPES).map(([code, d]) => (
            <path key={code} d={d} data-code={code} className={look(code)} />
          ))}
          {Object.entries(DOTS)
            .filter(([code]) => here.has(code))
            .map(([code, [x, y]]) => (
              <circle
                key={code}
                cx={x}
                cy={y}
                r={6}
                data-code={code}
                className={look(code)}
              />
            ))}
        </svg>
        {tip && shown && (
          <div
            className="vv-tip"
            style={{
              left: `clamp(5.5rem, ${tip.x}px, calc(100% - 5.5rem))`,
              top: tip.y,
            }}
          >
            <strong>{shown.name}</strong>
            <span>
              {shown.plays} {shown.plays === 1 ? "play" : "plays"}
            </span>
            <span>{shown.contact} went to Contact</span>
          </div>
        )}
      </div>
      <ul className="vv-key">
        <li>
          <i className="vv-land" />
          No plays
        </li>
        {groups.map((g) => (
          <li key={g.to}>
            <i className={`vv-shade-${shade(g.to)}`} />
            {g.from === g.to ? g.to : `${g.from} to ${g.to}`}
          </li>
        ))}
      </ul>
    </figure>
  );
}
