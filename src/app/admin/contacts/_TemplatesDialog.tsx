"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { ContactColumn } from "@/lib/contactTypes";
import DesignChoice from "./_DesignChoice";
import { blanks, EXAMPLES, FollowUp, Template } from "@/lib/templates";

interface Saved {
  templates: Template[];
  followUp: FollowUp;
}

const NEW = { id: "", name: "", subject: "", text: "", design: false };

export default function TemplatesDialog({
  templates,
  followUp,
  columns,
  onChange,
  onClose,
}: Saved & {
  columns: ContactColumn[];
  onChange: (next: Saved) => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const [edit, setEdit] = useState<Template | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [days, setDays] = useState(String(followUp.days));
  const [choice, setChoice] = useState(followUp.templateId ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const call = async (method: string, body?: object, query = "") => {
    if (busy) return false;
    setBusy(true);
    setError("");
    setDone("");
    try {
      const res = await fetch(`/api/admin/contacts/templates${query}`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body && JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "That was not saved. Please try again.");
        return false;
      }
      onChange(data);
      setChoice(data.followUp.templateId ?? "");
      return true;
    } catch {
      setError("Connection problem. Please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const saveTemplate = async (e: FormEvent) => {
    e.preventDefault();
    if (edit && (await call("PUT", edit))) setEdit(null);
  };

  const saveFollowUp = async (e: FormEvent) => {
    e.preventDefault();
    if (await call("PATCH", { templateId: choice || null, days: Number(days) }))
      setDone("Saved.");
  };

  /** Puts {name} and the like where the cursor is in the message. */
  const insert = (word: string) => {
    if (!edit) return;
    const box = textRef.current;
    const from = box?.selectionStart ?? edit.text.length;
    const to = box?.selectionEnd ?? from;
    const text = `${edit.text.slice(0, from)}{${word}}${edit.text.slice(to)}`;
    setEdit({ ...edit, text });
    requestAnimationFrame(() => {
      box?.focus();
      const end = from + word.length + 2;
      box?.setSelectionRange(end, end);
    });
  };

  return (
    <dialog
      ref={dialogRef}
      className="cs-dialog ct-dialog"
      aria-labelledby="ct-templates-title"
      onClose={onClose}
    >
      <h3 id="ct-templates-title" className="ct-h3">
        {!edit ? "Templates" : edit.id ? "Edit template" : "New template"}
      </h3>

      {edit ? (
        <form onSubmit={saveTemplate} noValidate>
          {!edit.id && !edit.text && (
            <p className="ct-start">
              Start from an example:{" "}
              {EXAMPLES.map((x) => (
                <button
                  key={x.name}
                  type="button"
                  className="ct-link"
                  onClick={() => setEdit({ id: "", ...x })}
                >
                  {x.name}
                </button>
              ))}
            </p>
          )}
          <label className="ct-label" htmlFor="ct-t-name">
            Name, only for you
          </label>
          <input
            id="ct-t-name"
            className="ct-input"
            maxLength={60}
            autoComplete="off"
            value={edit.name}
            onChange={(e) => setEdit({ ...edit, name: e.target.value })}
          />
          <label className="ct-label" htmlFor="ct-t-subject">
            Subject
          </label>
          <input
            id="ct-t-subject"
            className="ct-input"
            maxLength={200}
            autoComplete="off"
            value={edit.subject}
            onChange={(e) => setEdit({ ...edit, subject: e.target.value })}
          />
          <label className="ct-label" htmlFor="ct-t-text">
            Message
          </label>
          <textarea
            id="ct-t-text"
            ref={textRef}
            className="ct-input"
            rows={11}
            value={edit.text}
            onChange={(e) => setEdit({ ...edit, text: e.target.value })}
          />
          <p className="ct-sub">
            These are filled in for each contact. {"{subject}"} is the subject
            of your last email to them.
          </p>
          <div className="ct-blanks">
            {blanks(columns).map((word) => (
              <button
                key={word}
                type="button"
                className="ct-filter"
                onClick={() => insert(word)}
              >
                {`{${word}}`}
              </button>
            ))}
          </div>
          <DesignChoice
            draft={edit}
            onChange={(design) => setEdit({ ...edit, design })}
          />
          <p className="ct-error" role="alert">
            {error}
          </p>
          <div className="ct-actions ct-end">
            <button
              type="button"
              className="ct-btn"
              disabled={busy}
              onClick={() => {
                setEdit(null);
                setError("");
              }}
            >
              Cancel
            </button>
            <button type="submit" className="ct-btn ct-main" disabled={busy}>
              Save template
            </button>
          </div>
        </form>
      ) : (
        <>
          {!templates.length && (
            <p className="ct-sub">
              Write an email once, and use it for many contacts.
            </p>
          )}
          {templates.map((t) => (
            <div key={t.id} className="ct-column">
              {removing === t.id ? (
                <>
                  <span>Delete “{t.name}”? Written drafts stay.</span>
                  <button
                    type="button"
                    className="ct-btn ct-danger"
                    disabled={busy}
                    onClick={async () => {
                      if (
                        await call(
                          "DELETE",
                          undefined,
                          `?id=${encodeURIComponent(t.id)}`,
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
                  <span>
                    <b>{t.name}</b>
                    <br />
                    {t.subject}
                  </span>
                  <button
                    type="button"
                    className="ct-btn"
                    onClick={() => {
                      setEdit(t);
                      setError("");
                      setDone("");
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="ct-btn"
                    onClick={() => setRemoving(t.id)}
                  >
                    Delete
                  </button>
                </>
              )}
            </div>
          ))}
          <button
            type="button"
            className="ct-btn ct-dark"
            onClick={() => {
              setEdit(NEW);
              setError("");
              setDone("");
            }}
          >
            New template
          </button>

          {templates.length > 0 && (
            <form className="ct-follow" onSubmit={saveFollowUp} noValidate>
              <p className="ct-label">Follow-up</p>
              <p className="ct-sub">
                When someone has not replied to your first email, a second one
                is written as a draft. You send it.
              </p>
              <div className="ct-map">
                <label>
                  <span>Use this template</span>
                  <select
                    className="ct-input"
                    value={choice}
                    onChange={(e) => {
                      setChoice(e.target.value);
                      setDone("");
                    }}
                  >
                    <option value="">No follow-up</option>
                    {templates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>Days without a reply</span>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    className="ct-input"
                    value={days}
                    onChange={(e) => {
                      setDays(e.target.value);
                      setDone("");
                    }}
                  />
                </label>
              </div>
              <button type="submit" className="ct-btn" disabled={busy}>
                Save follow-up
              </button>
              <span className="ct-sent" role="status">
                {done}
              </span>
            </form>
          )}
          <p className="ct-error" role="alert">
            {error}
          </p>
          <div className="ct-actions ct-end">
            <button
              type="button"
              className="ct-btn"
              onClick={() => dialogRef.current?.close()}
            >
              Close
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}
