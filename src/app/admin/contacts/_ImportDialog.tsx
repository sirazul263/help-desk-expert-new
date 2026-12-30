"use client";

import { useEffect, useRef, useState } from "react";
import {
  CONTACT_FIELDS,
  ContactFields,
  FIELD_LABELS,
  guessColumns,
  parseTable,
} from "@/lib/contactTypes";

interface Sheet {
  name: string;
  rows: string[][];
}

interface Counts {
  add: number;
  existing: number;
  badEmail: number;
  empty: number;
}

const ALL = "all";
const bn = (n: number) => n.toLocaleString("bn-BD");
const headOf = (s: Sheet) => JSON.stringify(s.rows[0]);

async function readFile(file: File): Promise<Sheet[]> {
  if (/\.xlsx$/i.test(file.name)) {
    const { default: readExcelFile } = await import("read-excel-file/browser");
    const sheets = await readExcelFile(file);
    return sheets.map((s) => ({
      name: s.sheet,
      rows: s.data
        .map((r) => r.map((c) => (c === null ? "" : String(c))))
        .filter((r) => r.some((c) => c.trim())),
    }));
  }
  return [{ name: file.name, rows: parseTable(await file.text()) }];
}

/** Sheets that share the same headings can be uploaded together. */
function combine(sheets: Sheet[]): string[][] {
  return sheets.flatMap((s, i) => (i ? s.rows.slice(1) : s.rows));
}

export default function ImportDialog({
  onClose,
  onDone,
}: {
  onClose: () => void;
  onDone: (added: number, importId: string) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [sheets, setSheets] = useState<Sheet[]>([]);
  const [pick, setPick] = useState(ALL);
  const [columns, setColumns] = useState<Record<
    keyof ContactFields,
    number
  > | null>(null);
  const [hasHeader, setHasHeader] = useState(true);
  const [pasted, setPasted] = useState("");
  const [counts, setCounts] = useState<Counts | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const together =
    sheets.length > 1 && sheets.every((s) => headOf(s) === headOf(sheets[0]));
  const table = !sheets.length
    ? []
    : pick === ALL
      ? combine(sheets)
      : (sheets[Number(pick)]?.rows ?? []);

  const reset = () => {
    setSheets([]);
    setColumns(null);
    setCounts(null);
    setError("");
  };

  const start = (found: Sheet[]) => {
    const usable = found.filter((s) => s.rows.length);
    if (!usable.length) {
      setError("এখানে কোনো তথ্য পাওয়া যায়নি।");
      return;
    }
    const same = usable.every((s) => headOf(s) === headOf(usable[0]));
    const guess = guessColumns(usable[0].rows);
    // Only sheets with matching headings are safe to join.
    setPick(usable.length > 1 && same && guess.hasHeader ? ALL : "0");
    setSheets(usable);
    setColumns(guess.columns);
    setHasHeader(guess.hasHeader);
    setCounts(null);
    setError("");
  };

  const openFile = async (file: File | undefined) => {
    if (!file) return;
    reset();
    if (!/\.(xlsx|csv|tsv|txt)$/i.test(file.name)) {
      setError("Excel (.xlsx) বা CSV ফাইল দিন।");
      return;
    }
    setBusy(true);
    try {
      start(await readFile(file));
    } catch {
      setError("ফাইলটা পড়া যায়নি। Excel থেকে আবার .xlsx হিসেবে সেভ করে দিন।");
    } finally {
      setBusy(false);
    }
  };

  const records = () => {
    if (!columns) return [];
    return table.slice(hasHeader ? 1 : 0).map((r) =>
      Object.fromEntries(CONTACT_FIELDS.map((f) => [f, r[columns[f]] ?? ""])),
    );
  };

  const send = async (check: boolean) => {
    if (!columns || busy) return;
    if (columns.email < 0 && columns.website < 0) {
      setError("ওয়েবসাইট বা ইমেইল কোন কলামে আছে, সেটা বেছে দিন।");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/contacts/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: records(), check }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "আপলোড করা যায়নি। আবার চেষ্টা করুন।");
        return;
      }
      if (check || !data.importId) setCounts(data);
      else onDone(data.add, data.importId);
    } catch {
      setError(
        "সংযোগে সমস্যা হয়েছে। তালিকাটা দেখে নিয়ে আবার চেষ্টা করুন।",
      );
    } finally {
      setBusy(false);
    }
  };

  const width = Math.max(0, ...table.slice(0, 50).map((r) => r.length));
  const columnName = (i: number) =>
    (hasHeader && table[0]?.[i]?.trim()) || `কলাম ${bn(i + 1)}`;

  return (
    <dialog
      ref={dialogRef}
      className="cs-dialog ct-dialog"
      aria-labelledby="ct-import-title"
      onCancel={(e) => busy && e.preventDefault()}
      onClose={onClose}
    >
      <h3 id="ct-import-title" className="ct-h3">
        কনটাক্ট আপলোড
      </h3>

      {!sheets.length ? (
        <>
          <label className="ct-drop">
            <input
              type="file"
              accept=".xlsx,.csv,.tsv,.txt"
              disabled={busy}
              onChange={(e) => {
                openFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <strong>{busy ? "পড়া হচ্ছে…" : "Excel বা CSV ফাইল বেছে নিন"}</strong>
            <span>ওয়েবসাইট, নাম, ইমেইল আর ফোন যেকোনো ক্রমে থাকতে পারে</span>
          </label>
          <label className="ct-label" htmlFor="ct-paste">
            অথবা Excel থেকে কপি করে এখানে পেস্ট করুন
          </label>
          <textarea
            id="ct-paste"
            className="ct-input"
            rows={4}
            value={pasted}
            onChange={(e) => {
              setPasted(e.target.value);
              setError("");
            }}
          />
        </>
      ) : (
        columns && (
          <>
            {sheets.length > 1 && (
              <>
                <label className="ct-label" htmlFor="ct-sheet">
                  কোন শিট?
                </label>
                <select
                  id="ct-sheet"
                  className="ct-input"
                  value={pick}
                  disabled={busy}
                  onChange={(e) => {
                    const next = e.target.value;
                    const guess = guessColumns(
                      sheets[next === ALL ? 0 : Number(next)].rows,
                    );
                    setPick(next);
                    setColumns(guess.columns);
                    setHasHeader(guess.hasHeader);
                    setCounts(null);
                  }}
                >
                  {together && hasHeader && (
                    <option value={ALL}>
                      সব শিট একসঙ্গে ({bn(sheets.length)}টা)
                    </option>
                  )}
                  {sheets.map((s, i) => (
                    <option key={s.name} value={i}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </>
            )}
            <p className="ct-label">কোন কলামে কী আছে, মিলিয়ে নিন</p>
            <div className="ct-map">
              {CONTACT_FIELDS.map((f) => (
                <label key={f}>
                  <span>{FIELD_LABELS[f]}</span>
                  <select
                    className="ct-input"
                    value={columns[f]}
                    disabled={busy}
                    onChange={(e) => {
                      setColumns({ ...columns, [f]: Number(e.target.value) });
                      setCounts(null);
                      setError("");
                    }}
                  >
                    <option value={-1}>নেই</option>
                    {Array.from({ length: width }, (_, i) => (
                      <option key={i} value={i}>
                        {columnName(i)}
                      </option>
                    ))}
                  </select>
                  <small>
                    {table[hasHeader ? 1 : 0]?.[columns[f]] || "\u00a0"}
                  </small>
                </label>
              ))}
            </div>
            <label className="ct-check">
              <input
                type="checkbox"
                checked={hasHeader}
                disabled={busy || pick === ALL}
                onChange={(e) => {
                  setHasHeader(e.target.checked);
                  setCounts(null);
                }}
              />
              প্রথম সারিতে কলামের নাম আছে
            </label>
          </>
        )
      )}

      <div aria-live="polite">
        {counts && (
          <ul className="ct-counts">
            <li>
              <b>{bn(counts.add)}</b> নতুন, যোগ হবে
            </li>
            <li>
              <b>{bn(counts.existing)}</b> আগেই আছে, বাদ যাবে
            </li>
            {counts.badEmail > 0 && (
              <li>
                <b>{bn(counts.badEmail)}</b> ইমেইল ভুল, ইমেইল ছাড়া যোগ হবে
              </li>
            )}
            {counts.empty > 0 && (
              <li>
                <b>{bn(counts.empty)}</b> সাইট বা ইমেইল নেই, বাদ যাবে
              </li>
            )}
          </ul>
        )}
      </div>
      <p className="ct-error" role="alert">
        {error}
      </p>

      <div className="ct-actions ct-end">
        <button
          type="button"
          className="ct-btn"
          disabled={busy}
          onClick={() =>
            sheets.length ? reset() : dialogRef.current?.close()
          }
        >
          {sheets.length ? "অন্য ফাইল" : "বন্ধ"}
        </button>
        {!sheets.length ? (
          <button
            type="button"
            className="ct-btn ct-main"
            disabled={busy || !pasted.trim()}
            onClick={() => start([{ name: "paste", rows: parseTable(pasted) }])}
          >
            এগিয়ে যান
          </button>
        ) : counts ? (
          <button
            type="button"
            className="ct-btn ct-main"
            disabled={busy || !counts.add}
            onClick={() => send(false)}
          >
            {busy ? "তোলা হচ্ছে…" : `${bn(counts.add)}টা যোগ করুন`}
          </button>
        ) : (
          <button
            type="button"
            className="ct-btn ct-main"
            disabled={busy}
            onClick={() => send(true)}
          >
            {busy ? "গোনা হচ্ছে…" : "হিসাব দেখুন"}
          </button>
        )}
      </div>
    </dialog>
  );
}
