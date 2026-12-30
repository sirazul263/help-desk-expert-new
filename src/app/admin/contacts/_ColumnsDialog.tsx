"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { ContactColumn, HIDEABLE, Hideable } from "@/lib/contactTypes";

interface Columns {
  columns: ContactColumn[];
  hidden: Hideable[];
}

export default function ColumnsDialog({
  columns,
  hidden,
  onChange,
  onClose,
}: Columns & {
  onChange: (next: Columns) => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [names, setNames] = useState<Record<string, string>>({});
  const [newName, setNewName] = useState("");
  const [removing, setRemoving] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const call = async (method: string, body?: object, query = "") => {
    if (busy) return false;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/contacts/columns${query}`, {
        method,
        ...(body
          ? {
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(body),
            }
          : {}),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "That was not saved. Please try again.");
        return false;
      }
      onChange({ columns: data.columns, hidden: data.hidden });
      return true;
    } catch {
      setError("Connection problem. Please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (await call("POST", { name: newName })) setNewName("");
  };

  const rename = async (c: ContactColumn) => {
    const name = names[c.id];
    if (name === undefined || name.trim() === c.name) return;
    if (await call("PATCH", { id: c.id, name })) {
      setNames((prev) => {
        const next = { ...prev };
        delete next[c.id];
        return next;
      });
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="cs-dialog ct-dialog"
      aria-labelledby="ct-columns-title"
      onClose={onClose}
    >
      <h3 id="ct-columns-title" className="ct-h3">
        Columns
      </h3>
      <p className="ct-sub">
        Website, email and status are always shown.
      </p>

      <p className="ct-label">Show or hide</p>
      <div className="ct-shows">
        {(Object.keys(HIDEABLE) as Hideable[]).map((id) => (
          <label key={id} className="ct-check">
            <input
              type="checkbox"
              checked={!hidden.includes(id)}
              disabled={busy}
              onChange={(e) => call("PATCH", { id, hidden: !e.target.checked })}
            />
            {HIDEABLE[id]}
          </label>
        ))}
      </div>

      <p className="ct-label">Your columns</p>
      {!columns.length && <p className="ct-sub">None added yet.</p>}
      {columns.map((c) => (
        <div key={c.id} className="ct-column">
          {removing === c.id ? (
            <>
              <span>
                Delete “{c.name}” and everything written in it?
              </span>
              <button
                type="button"
                className="ct-btn ct-danger"
                disabled={busy}
                onClick={async () => {
                  if (
                    await call(
                      "DELETE",
                      undefined,
                      `?id=${encodeURIComponent(c.id)}`,
                    )
                  )
                    setRemoving(null);
                }}
              >
                Yes, delete
              </button>
              <button
                type="button"
                className="ct-btn"
                onClick={() => setRemoving(null)}
              >
                No
              </button>
            </>
          ) : (
            <>
              <input
                className="ct-input"
                aria-label={`Name of column ${c.name}`}
                maxLength={40}
                value={names[c.id] ?? c.name}
                onChange={(e) => {
                  setNames({ ...names, [c.id]: e.target.value });
                  setError("");
                }}
              />
              <button
                type="button"
                className="ct-btn"
                disabled={
                  busy || (names[c.id] ?? c.name).trim() === c.name
                }
                onClick={() => rename(c)}
              >
                Rename
              </button>
              <button
                type="button"
                className="ct-btn"
                onClick={() => setRemoving(c.id)}
              >
                Delete
              </button>
            </>
          )}
        </div>
      ))}

      <form className="ct-column ct-column-new" onSubmit={add}>
        <input
          className="ct-input"
          placeholder="New column, such as Country"
          aria-label="New column name"
          maxLength={40}
          value={newName}
          onChange={(e) => {
            setNewName(e.target.value);
            setError("");
          }}
        />
        <button type="submit" className="ct-btn ct-main" disabled={busy}>
          Add column
        </button>
      </form>
      <p className="ct-error" role="alert">
        {error}
      </p>
      <div className="ct-actions ct-end">
        <button
          type="button"
          className="ct-btn"
          onClick={() => dialogRef.current?.close()}
        >
          Done
        </button>
      </div>
    </dialog>
  );
}
