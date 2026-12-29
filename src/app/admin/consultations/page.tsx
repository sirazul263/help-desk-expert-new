"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { parseMeetingLink } from "@/lib/meetingLink";

type Status = "pending" | "in_progress" | "completed";

interface Consultation {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  company: string;
  role: string;
  agents: string;
  channels: string;
  volume: string;
  date: string;
  time: string;
  timezone: string;
  notes: string;
  source: string;
  status: Status;
  createdAt: string;
  meeting: { link: string; sentAt: string } | null;
}

const STATUS_LABELS: Record<Status, string> = {
  pending: "Pending",
  in_progress: "In Progress",
  completed: "Completed",
};

const STATUS_CLASS: Record<Status, string> = {
  pending: "cs-badge cs-pending",
  in_progress: "cs-badge cs-inprogress",
  completed: "cs-badge cs-completed",
};

function fmtDate(ymd: string) {
  return new Date(ymd + "T12:00:00").toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function ConsultationsPage() {
  const [rows, setRows] = useState<Consultation[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [meetingFor, setMeetingFor] = useState<Consultation | null>(null);
  const [link, setLink] = useState("");
  const [linkError, setLinkError] = useState("");
  const [sending, setSending] = useState(false);
  const [googleConnected, setGoogleConnected] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    fetch("/api/admin/consultations")
      .then((r) => r.json())
      .then((data) => { setRows(data); setLoading(false); })
      .catch(() => setLoading(false));
    fetch("/api/admin/google")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setGoogleConnected(!!data?.connected))
      .catch(() => {});
  }, []);

  const updateStatus = async (id: string, status: Status) => {
    setUpdating(id);
    try {
      const res = await fetch(`/api/admin/consultations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        setRows((prev) =>
          prev.map((r) => (r.id === id ? { ...r, status } : r)),
        );
      }
    } finally {
      setUpdating(null);
    }
  };

  const openMeeting = (row: Consultation) => {
    setMeetingFor(row);
    setLink(row.meeting?.link ?? "");
    setLinkError("");
    dialogRef.current?.showModal();
  };

  const sendMeeting = async (e: FormEvent) => {
    e.preventDefault();
    if (!meetingFor || sending) return;
    // With Google connected, an empty box means "make a Meet link for me".
    const create = googleConnected && !link.trim();
    if (!create && !parseMeetingLink(link)) {
      setLinkError("Enter a full Google Meet or Zoom link.");
      return;
    }
    setSending(true);
    setLinkError("");
    try {
      const res = await fetch(
        `/api/admin/consultations/${meetingFor.id}/meeting-link`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(create ? { create } : { link }),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        if (data.link) setLink(data.link);
        setLinkError(data.error || "The email could not be sent.");
        return;
      }
      setRows((prev) =>
        prev.map((r) => (r.id === meetingFor.id ? { ...r, meeting: data } : r)),
      );
      dialogRef.current?.close();
    } catch {
      setLinkError(
        "Connection problem. Check Sent Emails before trying again.",
      );
    } finally {
      setSending(false);
    }
  };

  const filtered = rows.filter((r) => {
    const q = search.toLowerCase();
    return (
      !q ||
      r.firstName.toLowerCase().includes(q) ||
      r.lastName.toLowerCase().includes(q) ||
      r.email.toLowerCase().includes(q) ||
      r.company.toLowerCase().includes(q)
    );
  });

  return (
    <div className="adm-content">
      <div className="cs-header">
        <div>
          <h2 className="cs-title">Consultations</h2>
          <p className="cs-subtitle">{rows.length} booking{rows.length !== 1 ? "s" : ""} total</p>
        </div>
        <input
          className="cs-search"
          placeholder="Search by name, email or company…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Status summary chips */}
      <div className="cs-summary">
        {(["pending", "in_progress", "completed"] as Status[]).map((s) => {
          const count = rows.filter((r) => r.status === s).length;
          return (
            <div key={s} className={`cs-summary-chip cs-summary-${s}`}>
              <span className="cs-summary-count">{count}</span>
              <span>{STATUS_LABELS[s]}</span>
            </div>
          );
        })}
      </div>

      <div className="cs-table-wrap">
        {loading ? (
          <div className="cs-empty">Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="cs-empty">No consultations found.</div>
        ) : (
          <table className="cs-table">
            <thead>
              <tr>
                <th>Client</th>
                <th>Company</th>
                <th>Appointment</th>
                <th>Agents</th>
                <th>Help needed</th>
                <th>Status</th>
                <th>Update</th>
                <th>Meeting</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.id}>
                  <td>
                    <div className="cs-client-name">
                      {row.firstName} {row.lastName}
                    </div>
                    <div className="cs-client-email">{row.email}</div>
                    <div className="cs-client-role">{row.role}</div>
                  </td>
                  <td>{row.company}</td>
                  <td>
                    <div className="cs-apt-date">{fmtDate(row.date)}</div>
                    <div className="cs-apt-time">{row.time}</div>
                    <div className="cs-apt-tz">{row.timezone}</div>
                  </td>
                  <td>{row.agents}</td>
                  <td>
                    <div className="cs-channels">
                      {row.channels || "—"}
                    </div>
                  </td>
                  <td>
                    <span className={STATUS_CLASS[row.status]}>
                      {STATUS_LABELS[row.status]}
                    </span>
                  </td>
                  <td>
                    <select
                      className="cs-status-select"
                      value={row.status}
                      disabled={updating === row.id}
                      onChange={(e) =>
                        updateStatus(row.id, e.target.value as Status)
                      }
                    >
                      <option value="pending">Pending</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                    </select>
                  </td>
                  <td>
                    {row.meeting && (
                      <a
                        className="cs-meeting-sent"
                        href={row.meeting.link}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Link sent{" "}
                        {new Date(row.meeting.sentAt).toLocaleDateString(
                          "en-GB",
                          { day: "numeric", month: "short" },
                        )}
                      </a>
                    )}
                    <button
                      type="button"
                      className={`cs-meeting-btn${row.meeting ? " cs-meeting-again" : ""}`}
                      onClick={() => openMeeting(row)}
                    >
                      {row.meeting ? "Send again" : "Send link"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <dialog
        ref={dialogRef}
        className="cs-dialog"
        aria-labelledby="cs-dialog-title"
        onCancel={(e) => sending && e.preventDefault()}
      >
        {meetingFor && (
          <form onSubmit={sendMeeting} noValidate>
            <h3 id="cs-dialog-title" className="cs-dialog-title">
              Send meeting link
            </h3>
            <dl className="cs-dialog-info">
              <dt>To</dt>
              <dd>
                {meetingFor.firstName} {meetingFor.lastName}
                <br />
                {meetingFor.email}
              </dd>
              <dt>Call</dt>
              <dd>
                {fmtDate(meetingFor.date)}, {meetingFor.time}
                <br />
                {meetingFor.timezone}
              </dd>
            </dl>
            <label className="cs-dialog-label" htmlFor="cs-link">
              {googleConnected
                ? "Google Meet or Zoom link (optional)"
                : "Google Meet or Zoom link"}
            </label>
            <input
              id="cs-link"
              className="cs-search cs-dialog-input"
              type="url"
              placeholder={
                googleConnected
                  ? "Leave empty to create a Meet link"
                  : "https://meet.google.com/abc-defg-hij"
              }
              value={link}
              onChange={(e) => {
                setLink(e.target.value);
                setLinkError("");
              }}
              aria-invalid={!!linkError}
              aria-describedby="cs-link-error"
              autoComplete="off"
              autoFocus
            />
            <p id="cs-link-error" className="cs-dialog-error" role="alert">
              {linkError}
            </p>
            <div className="cs-dialog-actions">
              <button
                type="button"
                className="cs-dialog-cancel"
                disabled={sending}
                onClick={() => dialogRef.current?.close()}
              >
                Cancel
              </button>
              <button type="submit" className="cs-meeting-btn" disabled={sending}>
                {sending
                  ? "Sending…"
                  : googleConnected && !link.trim()
                    ? "Create Meet link and send"
                    : "Send to client"}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </div>
  );
}
