"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { MAIL_EVENT, useAdminAlerts } from "./useAdminAlerts";

const CHECK_MS = 2 * 60 * 1000;
// A reply that came in just before the page was opened still gets a message.
const RECENT_MS = 15 * 60 * 1000;

function timeAgo(dateStr?: string) {
  if (!dateStr) return "";
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export default function AdminTopbar({ title = "Admin" }: { title?: string }) {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const queryClient = useQueryClient();
  const pathname = usePathname();
  const [openedAt] = useState(() => Date.now());
  const [closed, setClosed] = useState<string[]>([]);
  const { data, isLoading } = useAdminAlerts();
  const replies = data?.replies ?? [];
  const notifications = [...replies, ...(data?.notifications ?? [])];
  const news = replies.filter(
    (r) =>
      !closed.includes(r.id) &&
      (r.type === "failed" ||
        Date.parse(r.createdAt ?? "") > openedAt - RECENT_MS),
  );

  /* Look for new email while an admin page is open and in view */
  useEffect(() => {
    let busy = false;
    const check = async () => {
      if (busy || document.hidden) return;
      busy = true;
      try {
        // The clock can be late, so an open page also sends what is due.
        const due = await fetch("/api/scheduled-email", { method: "POST" });
        const { sent = 0, failed = 0 } = due.ok ? await due.json() : {};
        let changed = sent + failed;
        // A first check can have a lot to read, so it runs in a few rounds.
        for (let round = 0; round < 10; round++) {
          const res = await fetch(
            `/api/admin/mailbox/sync${round ? "" : "?auto"}`,
            { method: "POST" },
          );
          if (!res.ok) break;
          const result = await res.json();
          window.dispatchEvent(
            new CustomEvent(MAIL_EVENT, {
              detail: { ...result, added: result.added + changed },
            }),
          );
          changed = 0;
          if (!result.more) break;
        }
      } catch {
        // No connection. The next check tries again.
      } finally {
        busy = false;
        queryClient.invalidateQueries({ queryKey: ["notifications"] });
      }
    };
    const first = setTimeout(check, 500);
    const timer = setInterval(check, CHECK_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [queryClient]);

  /* Show the number in the browser tab too */
  useEffect(() => {
    const plain = document.title.replace(/^\(\d+\) /, "");
    document.title = replies.length ? `(${replies.length}) ${plain}` : plain;
  }, [replies.length, pathname]);

  /* Close dropdown when clicking outside */
  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  return (
    <>
      <div className="adm-topbar">
        <div className="adm-topbar-title">{title}</div>
        <div className="adm-topbar-actions">
          <div className="adm-search-wrap">
            <input className="table-search" placeholder="Search..." />
          </div>
          <div className="adm-notif" ref={dropdownRef}>
            <button
              className="btn-icon notif-trigger"
              aria-label={
                replies.length
                  ? `Notifications, ${replies.length} new`
                  : "Notifications"
              }
              onClick={() => setOpen((s) => !s)}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              {replies.length > 0 && (
                <span className="notif-badge">{replies.length}</span>
              )}
            </button>

            {open && (
              <div className="notif-dropdown">
                <div className="notif-dropdown-hdr">
                  <span>Notifications</span>
                  {replies.length > 0 && (
                    <span className="notif-count">{replies.length} new</span>
                  )}
                </div>

                <div className="notif-list">
                  {isLoading ? (
                    <div className="notif-item notif-empty">Loading...</div>
                  ) : notifications.length === 0 ? (
                    <div className="notif-item notif-empty">
                      No new notifications
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <Link
                        key={n.id}
                        href={n.url || "#"}
                        className={`notif-item ${n.type === "reply" || n.type === "failed" ? "notif-new" : ""}`}
                        onClick={() => setOpen(false)}
                      >
                        <span
                          className={`notif-icon ${n.type === "invoice" ? "notif-icon-inv" : n.type === "reply" || n.type === "failed" ? "notif-icon-reply" : "notif-icon-user"}`}
                        >
                          {n.type === "reply" || n.type === "failed" ? (
                            <svg
                              width="14"
                              height="14"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <rect x="3" y="5" width="18" height="14" rx="2" />
                              <path d="M3 7l9 6 9-6" />
                            </svg>
                          ) : n.type === "invoice" ? (
                            <svg
                              width="14"
                              height="14"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                              <polyline points="14 2 14 8 20 8" />
                              <line x1="16" y1="13" x2="8" y2="13" />
                              <line x1="16" y1="17" x2="8" y2="17" />
                            </svg>
                          ) : (
                            <svg
                              width="14"
                              height="14"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                              <circle cx="12" cy="7" r="4" />
                            </svg>
                          )}
                        </span>
                        <div className="notif-body">
                          <span className="notif-text">{n.text}</span>
                          {n.createdAt && (
                            <span className="notif-time">
                              {timeAgo(n.createdAt)}
                            </span>
                          )}
                        </div>
                      </Link>
                    ))
                  )}
                </div>

                <div className="notif-footer">
                  <Link href="/admin" onClick={() => setOpen(false)}>
                    View all activity
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="adm-alerts" role="status">
        {news.slice(0, 3).map((r) => (
          <div key={r.id} className="adm-alert">
            <span>{r.text}</span>
            <Link
              href={r.url ?? "/admin/contacts"}
              onClick={() => setClosed([...closed, r.id])}
            >
              Open
            </Link>
            <button
              type="button"
              aria-label="Close"
              onClick={() => setClosed([...closed, r.id])}
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
