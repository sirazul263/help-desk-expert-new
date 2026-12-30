"use client";

import { useLayoutEffect, useRef, useState } from "react";

export interface ColumnFilter {
  text?: string;
  has?: "filled" | "empty";
  values?: string[];
  period?: Period;
}

export type Period = "7" | "30" | "older" | "never";

export const PERIODS: Record<Period, string> = {
  "7": "Last 7 days",
  "30": "Last 30 days",
  older: "More than 30 days ago",
  never: "No contact yet",
};

const MAX_VALUES = 30;
const WIDTH = 270;

/** What a filter does, in a few words. */
export function describeFilter(f: ColumnFilter) {
  return [
    f.period && PERIODS[f.period].toLowerCase(),
    f.has === "filled" && "filled in",
    f.has === "empty" && "empty",
    f.text && `contains “${f.text}”`,
    f.values?.length && f.values.join(" or "),
  ]
    .filter(Boolean)
    .join(", ");
}

export default function ColumnMenu({
  label,
  kind,
  cells,
  filter,
  sort,
  onFilter,
  onSort,
}: {
  label: string;
  kind: "text" | "status" | "date";
  cells: () => string[];
  filter: ColumnFilter;
  sort: "up" | "down" | null;
  onFilter: (next: ColumnFilter) => void;
  onSort: (dir: "up" | "down" | null) => void;
}) {
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const active = Boolean(describeFilter(filter));

  let values: string[] = [];
  if (open && kind !== "date") {
    values = [...new Set(cells().filter(Boolean))];
    // A list of hundreds of different websites is no use; typing is quicker.
    if (values.length > MAX_VALUES) values = [];
    if (kind === "text") values.sort((a, b) => a.localeCompare(b));
  }

  const place = () => {
    const at = button.current?.getBoundingClientRect();
    if (!at || !menu.current) return;
    const left = Math.min(at.left, window.innerWidth - WIDTH - 12);
    menu.current.style.left = `${Math.max(12, left)}px`;
    const top = Math.min(at.bottom + 4, window.innerHeight - 340);
    menu.current.style.top = `${Math.max(12, top)}px`;
    menu.current.style.maxHeight = `${window.innerHeight - Math.max(12, top) - 12}px`;
  };

  // Filtering can move the table, and the menu stays under its column.
  useLayoutEffect(() => {
    if (open) place();
  }, [open, filter]);

  const sortNames =
    kind === "date"
      ? { up: "Oldest first", down: "Newest first" }
      : kind === "status"
        ? { up: "First step first", down: "Last step first" }
        : { up: "A to Z", down: "Z to A" };

  return (
    <>
      <button
        ref={button}
        type="button"
        className={`ct-head ${active || sort ? "ct-head-on" : ""}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        title={`Filter or sort by ${label}`}
        onClick={() => {
          place();
          menu.current?.togglePopover();
        }}
      >
        {label}
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          {sort ? (
            <path
              d={sort === "up" ? "M8 13V3M4 7l4-4 4 4" : "M8 3v10M4 9l4 4 4-4"}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            />
          ) : (
            <path
              d="M2 3h12L9.5 8.5V13l-3-1.5v-3z"
              fill={active ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          )}
        </svg>
      </button>
      <div
        ref={menu}
        popover="auto"
        role="dialog"
        aria-label={`Filter and sort ${label}`}
        className="ct-menu"
        onToggle={(e) => setOpen(e.newState === "open")}
      >
        {open && (
          <>
            <p className="ct-label">Sort</p>
            <div className="ct-menu-row">
              {(["up", "down"] as const).map((dir) => (
                <button
                  key={dir}
                  type="button"
                  className="ct-filter"
                  aria-pressed={sort === dir}
                  onClick={() => onSort(sort === dir ? null : dir)}
                >
                  {sortNames[dir]}
                </button>
              ))}
            </div>

            <p className="ct-label">Show only</p>
            {kind === "date" &&
              (Object.keys(PERIODS) as Period[]).map((p) => (
                <label key={p} className="ct-check">
                  <input
                    type="checkbox"
                    checked={filter.period === p}
                    onChange={() =>
                      onFilter({ period: filter.period === p ? undefined : p })
                    }
                  />
                  {PERIODS[p]}
                </label>
              ))}
            {kind === "text" && (
              <>
                <div className="ct-menu-row">
                  {(["filled", "empty"] as const).map((h) => (
                    <button
                      key={h}
                      type="button"
                      className="ct-filter"
                      aria-pressed={filter.has === h}
                      onClick={() =>
                        // An empty cell can't also hold a word or a value.
                        onFilter(
                          filter.has === h
                            ? { ...filter, has: undefined }
                            : h === "empty"
                              ? { has: h }
                              : { ...filter, has: h },
                        )
                      }
                    >
                      {h === "filled" ? "Filled in" : "Empty"}
                    </button>
                  ))}
                </div>
                <input
                  className="ct-input"
                  placeholder="Contains"
                  aria-label={`${label} contains`}
                  autoComplete="off"
                  value={filter.text ?? ""}
                  onChange={(e) =>
                    onFilter({
                      ...filter,
                      has: filter.has === "empty" ? undefined : filter.has,
                      text: e.target.value,
                    })
                  }
                />
              </>
            )}
            {values.map((v) => (
              <label key={v} className="ct-check">
                <input
                  type="checkbox"
                  checked={filter.values?.includes(v) ?? false}
                  onChange={(e) =>
                    onFilter({
                      ...filter,
                      has: filter.has === "empty" ? undefined : filter.has,
                      values: e.target.checked
                        ? [...(filter.values ?? []), v]
                        : filter.values?.filter((x) => x !== v),
                    })
                  }
                />
                {v}
              </label>
            ))}
            <div className="ct-menu-row ct-menu-end">
              <button
                type="button"
                className="ct-btn"
                disabled={!active}
                onClick={() => onFilter({})}
              >
                Clear
              </button>
              <button
                type="button"
                className="ct-btn ct-dark"
                onClick={() => menu.current?.hidePopover()}
              >
                Done
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
