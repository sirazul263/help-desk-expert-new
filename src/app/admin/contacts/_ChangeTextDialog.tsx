"use client";

import { useEffect, useRef, useState } from "react";
import { DraftChange, oneLineEnd } from "@/lib/changeText";

interface Result {
  total: number;
  changing: number;
  scheduled: number;
  emptied: number;
  example: { label: string; subject: string; text: string } | null;
}

/** The new email, with the words that were put in marked. */
function Marked({ text, words }: { text: string; words: string }) {
  if (!words) return <>{text}</>;
  return (
    <>
      {text.split(words).map((part, i) => (
        <span key={i}>
          {i > 0 && <mark>{words}</mark>}
          {part}
        </span>
      ))}
    </>
  );
}

/** Replaces the same words in all unsent emails at once. */
export default function ChangeTextDialog({
  drafts,
  scheduled,
  onClose,
  onDone,
}: {
  drafts: string[];
  scheduled: string[];
  onClose: () => void;
  onDone: (changed: number, changes: DraftChange[]) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [find, setFind] = useState("");
  const [next, setNext] = useState("");
  const [also, setAlso] = useState(true);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const edited = () => {
    setResult(null);
    setError("");
  };

  const send = async (check: boolean) => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/contacts/drafts/change", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ids: also ? [...drafts, ...scheduled] : drafts,
          find,
          next,
          check,
        }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "That did not work. Try again.");
      else if (check) setResult(data);
      else onDone(data.changed, data.changes);
    } catch {
      setError("Connection problem. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const emails = (n: number) => `${n} ${n === 1 ? "email" : "emails"}`;

  return (
    <dialog
      ref={dialogRef}
      className="cs-dialog ct-dialog"
      aria-labelledby="ct-change-title"
      onClose={onClose}
    >
      <h3 id="ct-change-title" className="ct-h3">
        Change text in all drafts
      </h3>
      <label className="ct-label" htmlFor="ct-find">
        Text now
      </label>
      <textarea
        id="ct-find"
        className="ct-input"
        rows={3}
        placeholder="Copy it from one of the drafts"
        value={find}
        disabled={busy}
        onChange={(e) => {
          setFind(e.target.value);
          edited();
        }}
      />
      <label className="ct-label" htmlFor="ct-next">
        New text
      </label>
      <textarea
        id="ct-next"
        className="ct-input"
        rows={3}
        placeholder="Leave empty to take the text out"
        value={next}
        disabled={busy}
        onChange={(e) => {
          setNext(e.target.value);
          edited();
        }}
      />
      {scheduled.length > 0 && (
        <label className="ct-check">
          <input
            type="checkbox"
            checked={also}
            disabled={busy}
            onChange={(e) => {
              setAlso(e.target.checked);
              edited();
            }}
          />
          Also in {scheduled.length} scheduled, they keep their time
        </label>
      )}
      <div aria-live="polite">
        {result && (
          <>
            <ul className="ct-counts">
              <li>
                <b>{result.changing}</b> of {emails(result.total)} will change
              </li>
              {result.scheduled > 0 && (
                <li>
                  <b>{result.scheduled}</b> of these are scheduled
                </li>
              )}
              {result.emptied > 0 && (
                <li>
                  <b>{result.emptied}</b> would be left empty, will be skipped
                </li>
              )}
            </ul>
            {!result.changing && !result.emptied && (
              <p className="ct-sub">
                None of them has exactly this text. Copy it from one of the
                drafts, with the same capitals and commas.
              </p>
            )}
            {result.example && (
              <>
                <p className="ct-label">
                  After the change, {result.example.label}
                </p>
                <div className="ct-event ct-event-email_out ct-example">
                  <strong>
                    <Marked
                      text={result.example.subject}
                      words={oneLineEnd(next)}
                    />
                  </strong>
                  <p>
                    <Marked
                      text={result.example.text}
                      words={oneLineEnd(next)}
                    />
                  </p>
                </div>
              </>
            )}
          </>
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
          onClick={() => dialogRef.current?.close()}
        >
          Close
        </button>
        <button
          type="button"
          className="ct-btn ct-main"
          disabled={busy || !find.trim() || result?.changing === 0}
          onClick={() => send(!result)}
        >
          {busy
            ? "One moment…"
            : result
              ? `Change ${emails(result.changing)}`
              : "Check"}
        </button>
      </div>
    </dialog>
  );
}
