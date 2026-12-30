"use client";

import { FormEvent, MouseEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  clientClocks,
  fmtClock,
  fmtDate,
  fmtSchedule,
  nextAfternoon,
  toInput,
} from "@/lib/schedule";
import WhenField from "./_WhenField";
import DesignChoice from "./_DesignChoice";
import { fillTemplate, leftBlank, Template } from "@/lib/templates";
import { MAIL_EVENT } from "@/components/Dashboard/useAdminAlerts";
import {
  CONTACT_FIELDS,
  CONTACT_STATUSES,
  ContactColumn,
  Draft,
  ContactFields,
  ContactRow,
  FIELD_LABELS,
  STATUS_LABELS,
} from "@/lib/contactTypes";

interface Detail extends ContactRow {
  draftSubject: string;
  draftText: string;
  draftDesign: boolean;
  events: {
    id: string;
    kind: string;
    subject: string;
    text: string;
    auto: boolean;
    at: string;
  }[];
}

const fmtTime = (iso: string) => `${fmtDate(iso)}, ${fmtClock(iso)}`;

/** Where this contact is in the list it was opened from. */
interface Steps {
  place: number;
  total: number;
  back: (() => void) | null;
  next: (() => void) | null;
  /** The button that led here. It keeps the focus, to be pressed again. */
  from: "back" | "next" | null;
}

/** Emails made from a web page are often full of empty lines. */
const tidy = (text: string) =>
  text.replace(/\n[^\S\n]*(?:\n[^\S\n]*){2,}/g, "\n\n").trim();

const EMPTY_MAIL: Draft = { subject: "", text: "", design: false };

const EVENT_LABELS: Record<string, string> = {
  email_out: "You sent",
  email_in: "They replied",
  email_auto: "Automatic reply",
  bounce: "Did not arrive",
  note: "Note",
  status: "Status",
};

export default function ContactPanel({
  id,
  columns,
  mailbox,
  nextDraft,
  steps,
  templates,
  onClose,
  onChange,
  onDelete,
}: {
  id: string;
  columns: ContactColumn[];
  mailbox: string | null;
  nextDraft: { label: string; left: number; open: () => void } | null;
  steps: Steps | null;
  templates: Template[];
  onClose: () => void;
  onChange: (c: ContactRow) => void;
  onDelete: (id: string) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutside = useRef(false);
  const [contact, setContact] = useState<Detail | null>(null);
  const [note, setNote] = useState("");
  const [edit, setEdit] = useState<
    (ContactFields & { extra: Record<string, string> }) | null
  >(null);
  const [mail, setMail] = useState<Draft>(EMPTY_MAIL);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  // The date and time box, while it is open.
  const [when, setWhen] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Why Back or Next did not leave this contact.
  const [stay, setStay] = useState("");
  const queryClient = useQueryClient();
  const changed = useRef(onChange);
  const url = `/api/admin/contacts/${id}`;

  useEffect(() => {
    changed.current = onChange;
  });

  useEffect(() => {
    dialogRef.current?.showModal();
    const open = async (first: boolean) => {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error();
        const c: Detail = await res.json();
        setContact(c);
        // Answer the latest email under its own subject.
        const last = c.events.find((e) => e.kind === "email_in");
        if (first && c.draftAt) {
          setMail({
            subject: c.draftSubject,
            text: c.draftText,
            design: c.draftDesign,
          });
        } else if (first && last) {
          const subject = last.subject.replace(/^(re:\s*)+/i, "");
          setMail({ subject: `Re: ${subject}`, text: "", design: false });
        }
        if (!c.newReplyAt) return;
        const seen = await fetch(url, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ read: c.newReplyAt }),
        });
        if (!seen.ok) return;
        const { events, ...row }: Detail = await seen.json();
        void events;
        changed.current(row);
        queryClient.invalidateQueries({ queryKey: ["notifications"] });
      } catch {
        if (first)
          setError("The contact could not be opened. Close it and try again.");
      }
    };
    open(true);
    const arrived = (e: Event) => {
      if ((e as CustomEvent).detail.added) open(false);
    };
    window.addEventListener(MAIL_EVENT, arrived);
    return () => window.removeEventListener(MAIL_EVENT, arrived);
  }, [url, queryClient]);

  const from = steps?.from;
  useEffect(() => {
    if (!from) return;
    dialogRef.current
      ?.querySelector<HTMLButtonElement>(`[data-step="${from}"]:enabled`)
      ?.focus();
  }, [from]);

  // Shown first, as long as it has not been answered.
  const lastMail = contact?.events.find((e) => e.kind.startsWith("email_"));
  const waiting = lastMail?.kind === "email_in" ? lastMail : null;
  const automatic = lastMail?.kind === "email_auto" ? lastMail : null;

  const show = (data: Detail) => {
    setContact(data);
    const { id, website, name, email, phone, status, lastContactAt, extra } =
      data;
    onChange({
      id,
      website,
      name,
      email,
      phone,
      status,
      lastContactAt,
      newReplyAt: data.newReplyAt,
      draftAt: data.draftAt,
      followUpAt: data.followUpAt,
      undeliveredAt: data.undeliveredAt,
      undeliveredNote: data.undeliveredNote,
      scheduledAt: data.scheduledAt,
      scheduleNote: data.scheduleNote,
      extra,
    });
  };

  const save = async (body: object): Promise<boolean> => {
    if (busy) return false;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "That was not saved. Please try again.");
        return false;
      }
      show(data);
      return true;
    } catch {
      setError("Connection problem. Please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const unsaved =
    contact &&
    !sent &&
    !contact.scheduledAt &&
    mail.text.trim() &&
    (mail.text.trim() !== contact.draftText ||
      mail.subject.trim() !== contact.draftSubject ||
      mail.design !== contact.draftDesign);

  const isOutside = (e: MouseEvent<HTMLDialogElement>) =>
    e.target === e.currentTarget &&
    e.clientX < e.currentTarget.getBoundingClientRect().left;

  /** Keeps what was written when the panel is closed or another one opened. */
  const keepText = () => {
    if (!unsaved) return;
    fetch(url, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ draft: mail }),
      keepalive: true,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => data && show(data))
      .catch(() => {});
  };

  const step = async (go: () => void) => {
    if (note.trim() || edit) {
      setStay(
        edit
          ? "Save or cancel your changes to the details first."
          : "Save your note first, or clear it.",
      );
      return;
    }
    if (unsaved && !(await save({ draft: mail }))) {
      setStay("Your email was not saved. Please try again.");
      return;
    }
    go();
  };

  const sendMail = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!mail.subject.trim() || !mail.text.trim()) {
      setError("Write a subject and a message.");
      return;
    }
    if (unfilled()) return;
    setBusy(true);
    setSending(true);
    setSent(false);
    setError("");
    try {
      const res = await fetch(`${url}/email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mail),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "The email was not sent. Please try again.");
        return;
      }
      show(data);
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      setMail(EMPTY_MAIL);
      setSent(true);
    } catch {
      setError(
        "Connection problem. Check your Sent folder before sending again.",
      );
    } finally {
      setBusy(false);
      setSending(false);
    }
  };

  /** Says what is still to be filled in, such as {name}. */
  const unfilled = () => {
    const left = leftBlank(mail);
    if (left.length) setError(`Fill in ${left.join(" and ")} first.`);
    return left.length > 0;
  };

  const applyTemplate = (templateId: string) => {
    const template = templates.find((t) => t.id === templateId);
    if (!template || !contact) return;
    const last = contact.events.find((e) => e.kind === "email_out");
    const filled = fillTemplate(template, contact, columns, last?.subject);
    setMail({
      subject: filled.subject,
      text: filled.text,
      design: filled.design,
    });
    setSent(false);
    setError(
      filled.missing.length
        ? `Nothing is known for ${filled.missing
            .map((m) => `{${m}}`)
            .join(" and ")}. Fill it in yourself.`
        : "",
    );
  };

  const schedule = async () => {
    if (!when) {
      setError("Write the date as DD/MM/YYYY and the time like 9:00.");
      return;
    }
    const at = new Date(when);
    if (!mail.subject.trim() || !mail.text.trim()) {
      setError("Write a subject and a message.");
      return;
    }
    if (unfilled()) return;
    if (isNaN(at.getTime()) || at.getTime() < new Date().getTime()) {
      setError("Choose a time that has not passed.");
      return;
    }
    if (unsaved && !(await save({ draft: mail }))) return;
    if (await save({ schedule: at.toISOString() })) setWhen(null);
  };

  const saveNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!note.trim()) {
      setError("Write something first.");
      return;
    }
    if (await save({ note })) setNote("");
  };

  const saveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (await save({ details: edit })) setEdit(null);
  };

  const remove = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(url, { method: "DELETE" });
      if (!res.ok) throw new Error();
      onDelete(id);
    } catch {
      setError("The contact was not deleted. Please try again.");
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="ct-panel"
      aria-labelledby="ct-panel-title"
      onClose={() => {
        keepText();
        onClose();
      }}
      onPointerDown={(e) => {
        pressedOutside.current = isOutside(e);
      }}
      onClick={(e) => {
        // A half-written note or edit is not saved, so only Close leaves it.
        if (!pressedOutside.current || !isOutside(e)) return;
        if (!note.trim() && !edit) dialogRef.current?.close();
      }}
    >
      <div className="ct-panel-bar">
        <h3 id="ct-panel-title" className="ct-h3">
          {contact ? contact.website || contact.email : "Loading…"}
        </h3>
        <button
          type="button"
          className="ct-btn"
          onClick={() => dialogRef.current?.close()}
        >
          Close
        </button>
        {steps && (
          <div className="ct-steps">
            <button
              type="button"
              className="ct-btn"
              data-step="back"
              disabled={busy || !steps.back}
              onClick={() => steps.back && step(steps.back)}
            >
              <ChevronLeft size={16} aria-hidden="true" />
              Back
            </button>
            <button
              type="button"
              className="ct-btn"
              data-step="next"
              disabled={busy || !steps.next}
              onClick={() => steps.next && step(steps.next)}
            >
              Next
              <ChevronRight size={16} aria-hidden="true" />
            </button>
            <span>
              {steps.place.toLocaleString("en")} of{" "}
              {steps.total.toLocaleString("en")}
            </span>
          </div>
        )}
        <p className="ct-error" role="alert">
          {(note.trim() || edit || error) && stay}
        </p>
      </div>

      {contact && !edit && (
        <div className="ct-panel-head">
          {contact.name && <p>{contact.name}</p>}
          {contact.email && (
            <p>
              <a href={`mailto:${contact.email}`}>{contact.email}</a>
            </p>
          )}
          {contact.phone && (
            <p>
              <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}>
                {contact.phone}
              </a>
            </p>
          )}
          {contact.website && (
            <p>
              <a
                href={`https://${contact.website}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open website
              </a>
            </p>
          )}
          <p>
            <button
              type="button"
              className="ct-link"
              onClick={() => {
                setError("");
                setEdit({
                  website: contact.website,
                  name: contact.name,
                  email: contact.email ?? "",
                  phone: contact.phone,
                  extra: contact.extra,
                });
              }}
            >
              Edit details
            </button>
          </p>
        </div>
      )}

      {contact && edit && (
        <form className="ct-edit" onSubmit={saveEdit} noValidate>
          {CONTACT_FIELDS.map((f) => (
            <label key={f} className="ct-label">
              {FIELD_LABELS[f]}
              <input
                className="ct-input"
                value={edit[f]}
                autoComplete="off"
                onChange={(e) => setEdit({ ...edit, [f]: e.target.value })}
              />
            </label>
          ))}
          {columns.map((c) => (
            <label key={c.id} className="ct-label">
              {c.name}
              <input
                className="ct-input"
                value={edit.extra[c.id] ?? ""}
                autoComplete="off"
                onChange={(e) =>
                  setEdit({
                    ...edit,
                    extra: { ...edit.extra, [c.id]: e.target.value },
                  })
                }
              />
            </label>
          ))}
          <div className="ct-actions">
            <button type="submit" className="ct-btn ct-dark" disabled={busy}>
              Save
            </button>
            <button
              type="button"
              className="ct-btn"
              onClick={() => {
                setEdit(null);
                setError("");
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {contact && (
        <>
          <div className="ct-set">
            <p className="ct-label">Status</p>
            {CONTACT_STATUSES.map((s) => (
              <button
                key={s}
                type="button"
                className={`ct-status ct-${s}`}
                aria-pressed={contact.status === s}
                disabled={busy}
                onClick={() => contact.status !== s && save({ status: s })}
              >
                {STATUS_LABELS[s]}
              </button>
            ))}
          </div>

          {contact.undeliveredAt && (
            <p className="ct-warn ct-warn-top">
              Your email to {contact.email} did not arrive.{" "}
              {contact.undeliveredNote}{" "}
              {/exist|closed/.test(contact.undeliveredNote)
                ? "Correct the address with Edit details, or delete the contact."
                : "You can try again in a few days."}
            </p>
          )}

          {waiting && (
            <section className="ct-note">
              <p className="ct-label">Their latest email</p>
              <div className="ct-event ct-event-email_in">
                <small>{fmtTime(waiting.at)}</small>
                {waiting.subject && <strong>{waiting.subject}</strong>}
                <p>{tidy(waiting.text)}</p>
              </div>
            </section>
          )}

          {automatic && (
            <section className="ct-note">
              <p className="ct-label">Automatic reply</p>
              <p className="ct-sub">
                Their system sent this by itself. You do not have to answer it.
              </p>
              <div
                className="ct-event ct-event-email_auto"
                tabIndex={0}
                role="group"
                aria-label="Automatic reply"
              >
                <small>{fmtTime(automatic.at)}</small>
                {automatic.subject && <strong>{automatic.subject}</strong>}
                <p>{tidy(automatic.text)}</p>
              </div>
            </section>
          )}

          {contact.email &&
            (contact.scheduledAt ? (
              <section className="ct-note">
                <p className="ct-label">Scheduled email</p>
                <div className="ct-event ct-event-email_out">
                  <small>
                    Goes out {fmtSchedule(contact.scheduledAt)}, your time
                  </small>
                  <small>{clientClocks(new Date(contact.scheduledAt))}</small>
                  {contact.draftDesign && (
                    <small>With the HelpDeskXpert design</small>
                  )}
                  <strong>{contact.draftSubject}</strong>
                  <p>{contact.draftText}</p>
                </div>
                <button
                  type="button"
                  className="ct-btn"
                  disabled={busy}
                  onClick={async () => {
                    const old = contact;
                    if (!(await save({ schedule: null }))) return;
                    setMail({
                      subject: old.draftSubject,
                      text: old.draftText,
                      design: old.draftDesign,
                    });
                    setWhen(toInput(new Date(old.scheduledAt ?? "")));
                  }}
                >
                  Stop or change
                </button>
              </section>
            ) : mailbox ? (
              <form className="ct-note ct-write" onSubmit={sendMail}>
                {contact.scheduleNote && (
                  <p className="ct-warn">
                    The scheduled email was not sent. {contact.scheduleNote}
                  </p>
                )}
                <label className="ct-label" htmlFor="ct-subject">
                  Email to {contact.email}
                </label>
                {templates.length > 0 && !mail.text.trim() && (
                  <select
                    className="ct-input ct-pick"
                    aria-label="Use a template"
                    value=""
                    onChange={(e) => applyTemplate(e.target.value)}
                  >
                    <option value="">Use a template</option>
                    {templates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                )}
                <input
                  id="ct-subject"
                  className="ct-input"
                  placeholder="Subject"
                  maxLength={200}
                  autoComplete="off"
                  value={mail.subject}
                  onChange={(e) => {
                    setMail({ ...mail, subject: e.target.value });
                    setError("");
                    setSent(false);
                  }}
                />
                <textarea
                  className="ct-input"
                  aria-label="Message"
                  placeholder="Message"
                  rows={6}
                  value={mail.text}
                  onChange={(e) => {
                    setMail({ ...mail, text: e.target.value });
                    setError("");
                    setSent(false);
                  }}
                />
                <DesignChoice
                  draft={mail}
                  onChange={(design) => {
                    setMail({ ...mail, design });
                    setSent(false);
                  }}
                />
                <button
                  type="submit"
                  className="ct-btn ct-main"
                  disabled={busy}
                >
                  {sending ? "Sending…" : `Send from ${mailbox}`}
                </button>{" "}
                <button
                  type="button"
                  className="ct-btn"
                  disabled={
                    busy || !(unsaved || (contact.draftAt && !mail.text.trim()))
                  }
                  onClick={() =>
                    save({
                      draft: mail.text.trim() ? mail : EMPTY_MAIL,
                    })
                  }
                >
                  {contact.draftAt && !mail.text.trim()
                    ? "Delete draft"
                    : contact.draftAt && !unsaved
                      ? "Draft saved"
                      : "Save draft"}
                </button>
                {when === null && !sent && (
                  <>
                    {" "}
                    <button
                      type="button"
                      className="ct-btn"
                      disabled={busy || !mail.text.trim()}
                      onClick={() => setWhen(toInput(nextAfternoon()))}
                    >
                      Schedule
                    </button>
                  </>
                )}
                {when !== null && (
                  <div className="ct-when">
                    <WhenField
                      id="ct-when"
                      label="Send at, in your time"
                      value={when}
                      onChange={(value) => {
                        setWhen(value);
                        setError("");
                      }}
                    />
                    <button
                      type="button"
                      className="ct-btn ct-dark"
                      disabled={busy}
                      onClick={schedule}
                    >
                      Schedule this email
                    </button>{" "}
                    <button
                      type="button"
                      className="ct-btn"
                      onClick={() => setWhen(null)}
                    >
                      Not now
                    </button>
                  </div>
                )}
                <p className="ct-sent" role="status">
                  {sent && "Email sent."}
                </p>
                {nextDraft && (sent || contact.draftAt) && (
                  <p className="ct-next">
                    <button
                      type="button"
                      className={`ct-btn ${sent ? "ct-dark" : ""}`}
                      disabled={busy}
                      onClick={() => {
                        keepText();
                        nextDraft.open();
                      }}
                    >
                      {sent ? "Next draft" : "Skip to next draft"}:{" "}
                      {nextDraft.label}
                    </button>
                    <span>{nextDraft.left} left</span>
                  </p>
                )}
              </form>
            ) : (
              <p className="ct-note">
                <Link className="ct-link" href="/admin/private-email">
                  Connect Private Email
                </Link>{" "}
                to write to them from here.
              </p>
            ))}

          <form className="ct-note" onSubmit={saveNote}>
            <label className="ct-label" htmlFor="ct-note">
              Note
            </label>
            <textarea
              id="ct-note"
              className="ct-input"
              rows={3}
              placeholder="What did you talk about?"
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                setStay("");
                setError("");
              }}
            />
            <button type="submit" className="ct-btn ct-dark" disabled={busy}>
              Save note
            </button>
          </form>
        </>
      )}
      <p className="ct-error ct-pad" role="alert">
        {error}
      </p>

      {contact && (
        <div className="ct-history">
          <p className="ct-label">History</p>
          {!contact.events.length && <p className="ct-sub">No contact yet.</p>}
          {contact.events.map((e) => (
            <div key={e.id} className={`ct-event ct-event-${e.kind}`}>
              <small>
                {EVENT_LABELS[e.kind] ?? "Note"}, {fmtTime(e.at)}
                {e.auto && e.kind === "status" && <b> Automatic</b>}
              </small>
              {e.subject && <strong>{e.subject}</strong>}
              <p>{tidy(e.text)}</p>
            </div>
          ))}
          <div className="ct-remove">
            {removing ? (
              <>
                <span>The contact and its history will be gone for good.</span>
                <button
                  type="button"
                  className="ct-btn ct-danger"
                  disabled={busy}
                  onClick={remove}
                >
                  Yes, delete
                </button>
                <button
                  type="button"
                  className="ct-btn"
                  onClick={() => setRemoving(false)}
                >
                  No
                </button>
              </>
            ) : (
              <button
                type="button"
                className="ct-link"
                onClick={() => setRemoving(true)}
              >
                Delete contact
              </button>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
