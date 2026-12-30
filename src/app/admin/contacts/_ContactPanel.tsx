"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import {
  CONTACT_FIELDS,
  CONTACT_STATUSES,
  ContactFields,
  ContactRow,
  FIELD_LABELS,
  STATUS_LABELS,
} from "@/lib/contactTypes";

interface Detail extends ContactRow {
  events: {
    id: string;
    kind: string;
    text: string;
    auto: boolean;
    at: string;
  }[];
}

const fmtTime = (iso: string) =>
  new Date(iso).toLocaleString("bn-BD", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

export default function ContactPanel({
  id,
  onClose,
  onChange,
  onDelete,
}: {
  id: string;
  onClose: () => void;
  onChange: (c: ContactRow) => void;
  onDelete: (id: string) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [contact, setContact] = useState<Detail | null>(null);
  const [note, setNote] = useState("");
  const [edit, setEdit] = useState<ContactFields | null>(null);
  const [removing, setRemoving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const url = `/api/admin/contacts/${id}`;

  useEffect(() => {
    dialogRef.current?.showModal();
    fetch(url)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setContact)
      .catch(() => setError("তথ্য খোলা যায়নি। বন্ধ করে আবার খুলুন।"));
  }, [url]);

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
        setError(data.error || "সেভ হয়নি। আবার চেষ্টা করুন।");
        return false;
      }
      setContact(data);
      const { id, website, name, email, phone, status, lastContactAt } = data;
      onChange({ id, website, name, email, phone, status, lastContactAt });
      return true;
    } catch {
      setError("সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const saveNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!note.trim()) {
      setError("আগে কিছু লিখুন।");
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
      setError("মোছা যায়নি। আবার চেষ্টা করুন।");
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="ct-panel"
      aria-labelledby="ct-panel-title"
      onClose={onClose}
    >
      <div className="ct-panel-head">
        <div>
          <h3 id="ct-panel-title" className="ct-h3">
            {contact ? contact.website || contact.email : "খুলছে…"}
          </h3>
          {contact && !edit && (
            <>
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
                    ওয়েবসাইট দেখুন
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
                    });
                  }}
                >
                  তথ্য বদলান
                </button>
              </p>
            </>
          )}
        </div>
        <button
          type="button"
          className="ct-btn"
          onClick={() => dialogRef.current?.close()}
        >
          বন্ধ
        </button>
      </div>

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
          <div className="ct-actions">
            <button type="submit" className="ct-btn ct-dark" disabled={busy}>
              সেভ করুন
            </button>
            <button
              type="button"
              className="ct-btn"
              onClick={() => {
                setEdit(null);
                setError("");
              }}
            >
              বাতিল
            </button>
          </div>
        </form>
      )}

      {contact && (
        <>
          <div className="ct-set">
            <p className="ct-label">অবস্থা বদলান</p>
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

          <form className="ct-note" onSubmit={saveNote}>
            <label className="ct-label" htmlFor="ct-note">
              নোট
            </label>
            <textarea
              id="ct-note"
              className="ct-input"
              rows={3}
              placeholder="কী কথা হলো, লিখে রাখুন"
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                setError("");
              }}
            />
            <button type="submit" className="ct-btn ct-dark" disabled={busy}>
              নোট রাখুন
            </button>
          </form>
        </>
      )}
      <p className="ct-error ct-pad" role="alert">
        {error}
      </p>

      {contact && (
        <div className="ct-history">
          <p className="ct-label">আগের সব</p>
          {!contact.events.length && (
            <p className="ct-sub">এখনো কোনো যোগাযোগ হয়নি।</p>
          )}
          {contact.events.map((e) => (
            <div key={e.id} className={`ct-event ct-event-${e.kind}`}>
              <small>
                {fmtTime(e.at)}
                {e.auto && <b> নিজে থেকে</b>}
              </small>
              <p>{e.text}</p>
            </div>
          ))}
          <div className="ct-remove">
            {removing ? (
              <>
                <span>এই কনটাক্ট আর নোট একেবারে মুছে যাবে।</span>
                <button
                  type="button"
                  className="ct-btn ct-danger"
                  disabled={busy}
                  onClick={remove}
                >
                  হ্যাঁ, মুছুন
                </button>
                <button
                  type="button"
                  className="ct-btn"
                  onClick={() => setRemoving(false)}
                >
                  না
                </button>
              </>
            ) : (
              <button
                type="button"
                className="ct-link"
                onClick={() => setRemoving(true)}
              >
                কনটাক্ট মুছুন
              </button>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
