"use client";

import { FormEvent, useState } from "react";

interface Status {
  hasKeys: boolean;
  connected: boolean;
  email: string | null;
}

type Message = { ok: boolean; text: string } | null;

export default function GoogleMeetSettings({
  initial,
  message: initialMessage,
}: {
  initial: Status;
  message: Message;
}) {
  const [status, setStatus] = useState(initial);
  const [message, setMessage] = useState<Message>(initialMessage);
  const [editing, setEditing] = useState(!initial.hasKeys);
  const [busy, setBusy] = useState(false);

  const call = async (init: RequestInit, done: string) => {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/google", init);
      const data = await res.json();
      if (!res.ok) {
        setMessage({ ok: false, text: data.error || "Something went wrong." });
        return;
      }
      setStatus(data);
      setEditing(!data.hasKeys);
      setMessage({ ok: true, text: done });
    } catch {
      setMessage({ ok: false, text: "Connection problem. Please try again." });
    } finally {
      setBusy(false);
    }
  };

  const saveKeys = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    call(
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: form.get("clientId"),
          clientSecret: form.get("clientSecret"),
        }),
      },
      "Keys saved. Now connect your Google account.",
    );
  };

  const remove = () => {
    if (
      window.confirm(
        "Disconnect Google and delete the saved keys? Meet links already sent will still work.",
      )
    ) {
      call({ method: "DELETE" }, "Google is disconnected and the keys are deleted.");
    }
  };

  return (
    <div className="adm-content">
      <h2 className="cs-title">Google Meet</h2>
      <p className="cs-subtitle">
        Connect Google once, then create Meet links from Consultations.
      </p>

      {message && (
        <p
          className={`gm-message ${message.ok ? "gm-ok" : "gm-bad"}`}
          role={message.ok ? "status" : "alert"}
        >
          {message.text}
        </p>
      )}

      <section className="gm-card">
        <h3 className="gm-heading">1. Google keys</h3>
        {editing ? (
          <form onSubmit={saveKeys} autoComplete="off">
            <label className="cs-dialog-label" htmlFor="gm-id">
              Client ID
            </label>
            <input
              id="gm-id"
              name="clientId"
              className="cs-search cs-dialog-input"
              placeholder="….apps.googleusercontent.com"
              required
            />
            <label className="cs-dialog-label gm-gap" htmlFor="gm-secret">
              Client secret
            </label>
            <input
              id="gm-secret"
              name="clientSecret"
              type="password"
              className="cs-search cs-dialog-input"
              autoComplete="new-password"
              required
            />
            <p className="gm-note">
              Stored encrypted. They can&apos;t be viewed here after saving.
            </p>
            <div className="gm-actions">
              <button className="cs-meeting-btn" disabled={busy}>
                {busy ? "Saving…" : "Save keys"}
              </button>
              {status.hasKeys && (
                <button
                  type="button"
                  className="cs-dialog-cancel"
                  onClick={() => setEditing(false)}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        ) : (
          <div className="gm-row">
            <span>Keys saved</span>
            <button
              type="button"
              className="cs-dialog-cancel"
              onClick={() => setEditing(true)}
            >
              Change keys
            </button>
          </div>
        )}
      </section>

      <section className="gm-card">
        <h3 className="gm-heading">2. Google account</h3>
        {status.connected ? (
          <div className="gm-row">
            <span>
              Connected as <strong>{status.email || "your Google account"}</strong>
            </span>
            <button
              type="button"
              className="cs-dialog-cancel"
              disabled={busy}
              onClick={remove}
            >
              Disconnect
            </button>
          </div>
        ) : status.hasKeys ? (
          <>
            <p className="gm-note gm-note-top">
              Choose contact@helpdeskxpert.com on Google&apos;s page and allow
              calendar access.
            </p>
            <a className="cs-meeting-btn gm-link" href="/api/admin/google/connect">
              Connect Google
            </a>
          </>
        ) : (
          <p className="gm-note gm-note-top">Save the keys first.</p>
        )}
      </section>
    </div>
  );
}
