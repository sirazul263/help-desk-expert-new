"use client";

import { useEffect, useRef, useState } from "react";
import { Draft } from "@/lib/contactTypes";
import { DesignPreview } from "./_DesignChoice";
import { Template } from "@/lib/templates";

interface Result {
  ready: number;
  /** How many of these have had an email before. */
  emailed: number;
  example: (Draft & { label: string }) | null;
  skipped: {
    noEmail: number;
    hasDraft: number;
    replied: number;
    undelivered: number;
  };
  missing: Record<string, number>;
}

/** Writes a draft from one template for all chosen contacts. */
export default function UseTemplateDialog({
  ids,
  templates,
  onClose,
  onDone,
}: {
  ids: string[];
  templates: Template[];
  onClose: () => void;
  onDone: (written: number) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [templateId, setTemplateId] = useState(templates[0]?.id ?? "");
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const send = async (check: boolean) => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/contacts/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ templateId, ids, check }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "That did not work. Try again.");
      else if (check) setResult(data);
      else onDone(data.ready);
    } catch {
      setError("Connection problem. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const left = result
    ? [
        [result.skipped.noEmail, "without an email address"],
        [result.skipped.hasDraft, "already have a draft"],
        [result.skipped.replied, "have a new reply"],
        [result.skipped.undelivered, "have an address that does not work"],
        ...Object.entries(result.missing).map(([word, n]) => [
          n,
          `have nothing for {${word}}`,
        ]),
      ].filter(([n]) => n)
    : [];

  return (
    <dialog
      ref={dialogRef}
      className="cs-dialog ct-dialog"
      aria-labelledby="ct-use-title"
      onClose={onClose}
    >
      <h3 id="ct-use-title" className="ct-h3">
        Write drafts from a template
      </h3>
      <label className="ct-label" htmlFor="ct-use">
        Template
      </label>
      <select
        id="ct-use"
        className="ct-input"
        value={templateId}
        disabled={busy}
        onChange={(e) => {
          setTemplateId(e.target.value);
          setResult(null);
          setError("");
        }}
      >
        {templates.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name}
          </option>
        ))}
      </select>
      <div aria-live="polite">
        {result && (
          <>
            <ul className="ct-counts">
              <li>
                <b>{result.ready}</b> drafts will be written
              </li>
              {result.emailed > 0 && (
                <li>
                  <b>{result.emailed}</b> of these already had an email from you
                </li>
              )}
              {left.map(([n, why]) => (
                <li key={why}>
                  <b>{n}</b> {why}, will be skipped
                </li>
              ))}
            </ul>
            {result.example && (
              <>
                <p className="ct-label">Example, {result.example.label}</p>
                {result.example.design ? (
                  <DesignPreview
                    subject={result.example.subject}
                    text={result.example.text}
                  />
                ) : (
                  <div className="ct-event ct-event-email_out ct-example">
                    <strong>{result.example.subject}</strong>
                    <p>{result.example.text}</p>
                  </div>
                )}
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
          disabled={busy || result?.ready === 0}
          onClick={() => send(!result)}
        >
          {busy
            ? "One moment…"
            : result
              ? `Write ${result.ready} drafts`
              : "Check"}
        </button>
      </div>
    </dialog>
  );
}
