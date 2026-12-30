"use client";

import { useEffect, useRef, useState } from "react";
import {
  CONTACT_FIELDS,
  ContactColumn,
  guessColumns,
  IMPORT_FIELDS,
  IMPORT_LABELS,
  ImportField,
  parseTable,
} from "@/lib/contactTypes";

interface Sheet {
  name: string;
  rows: string[][];
}

interface Counts {
  add: number;
  existing: number;
  drafts: number;
  badEmail: number;
  empty: number;
}

const ALL = "all";
const num = (n: number) => n.toLocaleString("en-GB");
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
  columns: added,
  onClose,
  onDone,
}: {
  columns: ContactColumn[];
  onClose: () => void;
  onDone: (added: number, drafts: number, importId?: string) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [sheets, setSheets] = useState<Sheet[]>([]);
  const [pick, setPick] = useState(ALL);
  const [columns, setColumns] = useState<Record<ImportField, number> | null>(
    null,
  );
  const [hasHeader, setHasHeader] = useState(true);
  // Other columns in the file that should come along, by position.
  const [extras, setExtras] = useState<Set<number>>(new Set());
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
    setExtras(new Set());
    setColumns(null);
    setCounts(null);
    setError("");
  };

  const match = (name: string) =>
    added.find((c) => c.name.toLowerCase() === name.trim().toLowerCase());

  /** Columns in the file that have the same name as one already added. */
  const known = (rows: string[][], header: boolean) =>
    new Set(
      header ? rows[0].flatMap((name, i) => (match(name) ? [i] : [])) : [],
    );

  const start = (found: Sheet[]) => {
    const usable = found.filter((s) => s.rows.length);
    if (!usable.length) {
      setError("Nothing was found here.");
      return;
    }
    const same = usable.every((s) => headOf(s) === headOf(usable[0]));
    const guess = guessColumns(usable[0].rows);
    // Only sheets with matching headings are safe to join.
    setPick(usable.length > 1 && same && guess.hasHeader ? ALL : "0");
    setSheets(usable);
    setColumns(guess.columns);
    setHasHeader(guess.hasHeader);
    setExtras(known(usable[0].rows, guess.hasHeader));
    setCounts(null);
    setError("");
  };

  const openFile = async (file: File | undefined) => {
    if (!file) return;
    reset();
    if (!/\.(xlsx|csv|tsv|txt)$/i.test(file.name)) {
      setError("Choose an Excel (.xlsx) or CSV file.");
      return;
    }
    setBusy(true);
    try {
      start(await readFile(file));
    } catch {
      setError(
        "The file could not be read. Save it again from Excel as .xlsx.",
      );
    } finally {
      setBusy(false);
    }
  };

  const records = (ids: Map<number, string>) => {
    if (!columns) return [];
    return table.slice(hasHeader ? 1 : 0).map((r) => ({
      ...Object.fromEntries(
        CONTACT_FIELDS.map((f) => [f, r[columns[f]] ?? ""]),
      ),
      extra: Object.fromEntries([...ids].map(([i, id]) => [id, r[i] ?? ""])),
      draft: {
        subject: r[columns.subject] ?? "",
        text: r[columns.message] ?? "",
      },
    }));
  };

  /** Finds or creates the added column for each chosen file column. */
  const columnIds = async () => {
    const ids = new Map<number, string>();
    for (const i of others.filter((x) => extras.has(x))) {
      const name = columnName(i);
      let id = match(name)?.id;
      if (!id) {
        const res = await fetch("/api/admin/contacts/columns", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(`${name}: ${data.error}`);
        id = data.id as string;
      }
      ids.set(i, id);
    }
    return ids;
  };

  const send = async (check: boolean) => {
    if (!columns || busy) return;
    if (columns.email < 0 && columns.website < 0) {
      setError("Choose the column that holds the website or the email.");
      return;
    }
    setBusy(true);
    setError("");
    let ids = new Map<number, string>();
    if (!check) {
      try {
        ids = await columnIds();
      } catch (e) {
        setError((e as Error).message);
        setBusy(false);
        return;
      }
    }
    try {
      const res = await fetch("/api/admin/contacts/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: records(ids), check }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "The upload did not work. Please try again.");
        return;
      }
      if (check || !data.done) setCounts(data);
      else onDone(data.add, data.drafts, data.importId);
    } catch {
      setError("Connection problem. Check the list before trying again.");
    } finally {
      setBusy(false);
    }
  };

  const width = Math.max(0, ...table.slice(0, 50).map((r) => r.length));
  const columnName = (i: number) =>
    (hasHeader && table[0]?.[i]?.trim().slice(0, 40)) || `Column ${i + 1}`;
  const others = Array.from({ length: width }, (_, i) => i).filter(
    (i) => columns && !Object.values(columns).includes(i),
  );

  return (
    <dialog
      ref={dialogRef}
      className="cs-dialog ct-dialog"
      aria-labelledby="ct-import-title"
      onCancel={(e) => busy && e.preventDefault()}
      onClose={onClose}
    >
      <h3 id="ct-import-title" className="ct-h3">
        Upload contacts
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
            <strong>{busy ? "Reading…" : "Choose an Excel or CSV file"}</strong>
            <span>The columns can be in any order</span>
          </label>
          <label className="ct-label" htmlFor="ct-paste">
            Or copy cells from Excel and paste them here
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
                  Which sheet?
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
                    setExtras(
                      known(
                        sheets[next === ALL ? 0 : Number(next)].rows,
                        guess.hasHeader,
                      ),
                    );
                    setCounts(null);
                  }}
                >
                  {together && hasHeader && (
                    <option value={ALL}>
                      All {num(sheets.length)} sheets together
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
            <p className="ct-label">Check which column holds what</p>
            <div className="ct-map">
              {IMPORT_FIELDS.map((f) => (
                <label key={f}>
                  <span>{IMPORT_LABELS[f]}</span>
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
                    <option value={-1}>Not in this file</option>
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
            {others.length > 0 && (
              <>
                <p className="ct-label">
                  Other columns in the file. Tick the ones to keep
                </p>
                <div className="ct-shows">
                  {others.map((i) => (
                    <label key={i} className="ct-check">
                      <input
                        type="checkbox"
                        checked={extras.has(i)}
                        disabled={busy}
                        onChange={() => {
                          const next = new Set(extras);
                          if (!next.delete(i)) next.add(i);
                          setExtras(next);
                          setError("");
                        }}
                      />
                      {columnName(i)}
                    </label>
                  ))}
                </div>
              </>
            )}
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
              The first row holds the column names
            </label>
          </>
        )
      )}

      <div aria-live="polite">
        {counts && (
          <ul className="ct-counts">
            <li>
              <b>{num(counts.add)}</b> new, will be added
            </li>
            <li>
              <b>{num(counts.existing)}</b> already on the list, will not be
              added again
            </li>
            {counts.drafts > 0 && (
              <li>
                <b>{num(counts.drafts)}</b> emails, will be saved as drafts
              </li>
            )}
            {columns && columns.message >= 0 && !counts.drafts && (
              <li>
                <b>0</b> emails to save as drafts
              </li>
            )}
            {counts.badEmail > 0 && (
              <li>
                <b>{num(counts.badEmail)}</b> with a wrong email, added without
                it
              </li>
            )}
            {counts.empty > 0 && (
              <li>
                <b>{num(counts.empty)}</b> without a website or email, will be
                skipped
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
          onClick={() => (sheets.length ? reset() : dialogRef.current?.close())}
        >
          {sheets.length ? "Use another file" : "Close"}
        </button>
        {!sheets.length ? (
          <button
            type="button"
            className="ct-btn ct-main"
            disabled={busy || !pasted.trim()}
            onClick={() => start([{ name: "paste", rows: parseTable(pasted) }])}
          >
            Continue
          </button>
        ) : counts ? (
          <button
            type="button"
            className="ct-btn ct-main"
            disabled={busy || (!counts.add && !counts.drafts)}
            onClick={() => send(false)}
          >
            {busy
              ? "Saving…"
              : counts.add
                ? `Add ${num(counts.add)}`
                : `Save ${num(counts.drafts)} drafts`}
          </button>
        ) : (
          <button
            type="button"
            className="ct-btn ct-main"
            disabled={busy}
            onClick={() => send(true)}
          >
            {busy ? "Counting…" : "Check the file"}
          </button>
        )}
      </div>
    </dialog>
  );
}
