"use client";

import { useRef, useState } from "react";

/** A cell that can be written in: double-click it, or use the pencil. */
export default function Cell({
  value,
  label,
  onSave,
}: {
  value: string;
  label: string;
  /** Returns what went wrong, or nothing when it was saved. */
  onSave: (next: string) => Promise<string | undefined>;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Enter and Escape also take the focus away, which would save a second time.
  const done = useRef(false);

  const start = () => {
    done.current = false;
    setError("");
    setDraft(value);
  };

  const save = async () => {
    if (done.current || draft === null) return;
    if (draft.trim() === value) {
      done.current = true;
      setDraft(null);
      return;
    }
    done.current = true;
    setBusy(true);
    const problem = await onSave(draft);
    setBusy(false);
    if (problem) {
      done.current = false;
      setError(problem);
    } else setDraft(null);
  };

  if (draft === null) {
    return (
      <div className="ct-cell ct-cell-view" onDoubleClick={start}>
        <span title={value || undefined}>{value}</span>
        <button
          type="button"
          className="ct-pencil"
          aria-label={`Write in ${label}`}
          title="Write here"
          onClick={start}
        >
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path
              d="M11 2.5l2.5 2.5L6 12.5l-3.2.7.7-3.2z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    );
  }
  return (
    <div className="ct-cell">
      <input
        className="ct-input"
        aria-label={label}
        aria-invalid={Boolean(error)}
        autoFocus
        autoComplete="off"
        maxLength={500}
        readOnly={busy}
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value);
          setError("");
        }}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === "Enter") save();
          if (e.key === "Escape") {
            done.current = true;
            setDraft(null);
          }
        }}
      />
      {error && (
        <small className="ct-cell-error" role="alert">
          {error}
        </small>
      )}
    </div>
  );
}
