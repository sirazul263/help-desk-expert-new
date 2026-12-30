"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

interface Status {
  connected: boolean;
  email: string | null;
}

export default function PrivateEmailSettings({ initial }: { initial: Status }) {
  const [status, setStatus] = useState(initial);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);

  const call = async (init: RequestInit, done: string) => {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/mailbox", init);
      const data = await res.json();
      if (!res.ok) {
        setMessage({ ok: false, text: data.error || "Something went wrong." });
        return;
      }
      setStatus(data);
      setMessage({ ok: true, text: done });
    } catch {
      setMessage({ ok: false, text: "Connection problem. Please try again." });
    } finally {
      setBusy(false);
    }
  };

  const connect = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    call(
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(form)),
      },
      "Private Email is connected.",
    );
  };

  const remove = () => {
    if (
      window.confirm(
        "Disconnect Private Email and delete the saved password? Emails already in Contacts stay there.",
      )
    ) {
      call({ method: "DELETE" }, "Private Email is disconnected.");
    }
  };

  return (
    <div className="adm-content">
      <h2 className="cs-title">Private Email</h2>
      <p className="cs-subtitle">
        Connect your mailbox once, then write to contacts and see their replies
        in Contacts.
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
        {status.connected ? (
          <>
            <div className="gm-row">
              <span>
                Connected as <strong>{status.email}</strong>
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
            <p className="gm-note">
              Only email to and from people in Contacts is copied here.
              Everything else stays in your mailbox, and nothing there is
              changed or deleted.
            </p>
            <Link className="cs-meeting-btn gm-link" href="/admin/contacts">
              Open Contacts
            </Link>
          </>
        ) : (
          <form onSubmit={connect} autoComplete="off">
            <label className="cs-dialog-label" htmlFor="pe-email">
              Email address
            </label>
            <input
              id="pe-email"
              name="email"
              type="email"
              className="cs-search cs-dialog-input"
              defaultValue="contact@helpdeskxpert.com"
              autoComplete="off"
              required
            />
            <label className="cs-dialog-label gm-gap" htmlFor="pe-password">
              Application password
            </label>
            <input
              id="pe-password"
              name="password"
              type="password"
              className="cs-search cs-dialog-input"
              autoComplete="new-password"
              required
            />
            <p className="gm-note">
              Make one in Private Email&apos;s settings instead of using your
              main password. It is stored encrypted, can&apos;t be viewed here
              after saving, and you can cancel it there at any time.
            </p>
            <label className="cs-dialog-label" htmlFor="pe-name">
              Name clients see
            </label>
            <input
              id="pe-name"
              name="senderName"
              className="cs-search cs-dialog-input"
              defaultValue="HelpDeskXpert"
              maxLength={80}
              required
            />
            <div className="gm-actions gm-gap">
              <button className="cs-meeting-btn" disabled={busy}>
                {busy ? "Checking…" : "Connect"}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
