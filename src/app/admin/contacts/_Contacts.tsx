"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { MAIL_EVENT } from "@/components/Dashboard/useAdminAlerts";
import {
  CONTACT_FIELDS,
  CONTACT_STATUSES,
  ContactColumn,
  ContactRow,
  ContactStatus,
  csvCell,
  FIELD_LABELS,
  Hideable,
  REPLIED_FIRST,
  STATUS_LABELS,
} from "@/lib/contactTypes";
import ImportDialog from "./_ImportDialog";
import ColumnsDialog from "./_ColumnsDialog";
import Cell from "./_Cell";
import TemplatesDialog from "./_TemplatesDialog";
import UseTemplateDialog from "./_UseTemplateDialog";
import { FollowUp, Template } from "@/lib/templates";
import ChangeTextDialog from "./_ChangeTextDialog";
import type { DraftChange } from "@/lib/changeText";
import ScheduleDialog from "./_ScheduleDialog";
import { fmtClock, fmtDate, fmtSchedule } from "@/lib/schedule";
import ContactPanel from "./_ContactPanel";
import ColumnMenu, { ColumnFilter, describeFilter } from "./_ColumnMenu";

const PAGE = 100;
const DAY_MS = 24 * 60 * 60 * 1000;
const EMPTY = { website: "", name: "", email: "", phone: "" };

interface Mailbox {
  connected: boolean;
  email: string | null;
  checkedAt: string | null;
}

type View =
  | ContactStatus
  | "all"
  | "unread"
  | "automatic"
  | "drafts"
  | "scheduled"
  | "undelivered";

const hasFailed = (r: ContactRow) =>
  Boolean(r.scheduleNote && r.scheduleNote !== REPLIED_FIRST);
/** Only their system has answered so far, not a person. */
const isAutomatic = (r: ContactRow) =>
  Boolean(r.autoReplyAt && r.status === "emailed" && !r.undeliveredAt);
const isDraft = (r: ContactRow) => Boolean(r.draftAt && !r.scheduledAt);

interface HeadColumn {
  id: string;
  label: string;
  kind: "text" | "status" | "date";
  value: (r: ContactRow) => string;
}

function passes(col: HeadColumn, f: ColumnFilter, r: ContactRow, now: number) {
  const v = col.value(r);
  if (f.period) {
    if (f.period === "never") return !v;
    if (!v) return false;
    const days = (now - Date.parse(v)) / DAY_MS;
    return f.period === "older" ? days > 30 : days <= Number(f.period);
  }
  if (f.has === "filled" && !v) return false;
  if (f.has === "empty" && v) return false;
  if (f.text && !v.toLowerCase().includes(f.text.trim().toLowerCase()))
    return false;
  return !f.values?.length || f.values.includes(v);
}

const num = (n: number) => n.toLocaleString("en-GB");
const count = (n: number, word: string) =>
  `${num(n)} ${word}${n === 1 ? "" : "s"}`;

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

function fmtDay(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  if (sameDay(d, today)) return "Today";
  return fmtDate(d);
}

interface ListData {
  contacts: ContactRow[];
  columns: ContactColumn[];
  hidden: Hideable[];
  templates: Template[];
  followUp: FollowUp;
  mailbox: Mailbox;
}

export default function Contacts({ initial }: { initial: ListData | null }) {
  const [rows, setRows] = useState<ContactRow[]>(initial?.contacts ?? []);
  const [columns, setColumns] = useState<ContactColumn[]>(
    initial?.columns ?? [],
  );
  const [hidden, setHidden] = useState<Hideable[]>(initial?.hidden ?? []);
  const [mailbox, setMailbox] = useState<Mailbox | null>(
    initial?.mailbox ?? null,
  );
  const [templates, setTemplates] = useState<Template[]>(
    initial?.templates ?? [],
  );
  const [followUp, setFollowUp] = useState<FollowUp>(
    initial?.followUp ?? { templateId: null, days: 5 },
  );
  const [checking, setChecking] = useState(false);
  const [mailError, setMailError] = useState("");
  const [state, setState] = useState<"loading" | "ready" | "failed">(
    initial ? "ready" : "loading",
  );
  const [filter, setFilter] = useState<View>("all");
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Record<string, ColumnFilter>>({});
  const [sort, setSort] = useState<{ id: string; dir: "up" | "down" } | null>(
    null,
  );
  // The time the page was opened, for "last 7 days" and the like.
  const [now] = useState(() => Date.now());
  const [limit, setLimit] = useState(PAGE);
  const [draft, setDraft] = useState(EMPTY);
  const [addError, setAddError] = useState("");
  const [adding, setAdding] = useState(false);
  const [chosenId, setOpenId] = useState<string | null>(null);
  // The list as it was when a contact was opened. Reading or sending can take
  // a contact out of the list in view, and Back and Next still have to work.
  const [trail, setTrail] = useState<string[]>([]);
  const [cameFrom, setCameFrom] = useState<"back" | "next" | null>(null);
  // A new reply in the bell opens the page with its contact.
  const router = useRouter();
  const linkedId = useSearchParams().get("open");
  const openId = chosenId ?? linkedId;
  const closePanel = () => {
    setOpenId(null);
    if (linkedId) router.replace("/admin/contacts", { scroll: false });
  };
  const [dialog, setDialog] = useState<
    "import" | "columns" | "schedule" | "templates" | "use" | "change" | null
  >(null);
  const [chosen, setChosen] = useState<Set<string>>(new Set());
  const [confirming, setConfirming] = useState<false | "contacts" | "drafts">(
    false,
  );
  const [notice, setNotice] = useState<{
    text: string;
    undo?: string;
    undoDrafts?: DraftChange[];
  } | null>(null);
  const siteRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const sheetRef = useRef<HTMLDivElement>(null);
  const syncing = useRef(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/contacts");
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json();
      setRows(data.contacts);
      setColumns(data.columns);
      setHidden(data.hidden);
      setTemplates(data.templates);
      setFollowUp(data.followUp);
      setMailbox(data.mailbox);
      setState("ready");
      return data.mailbox as Mailbox;
    } catch {
      setState("failed");
      return null;
    }
  }, []);

  const checkMail = useCallback(async () => {
    if (syncing.current) return;
    syncing.current = true;
    setChecking(true);
    setMailError("");
    try {
      // A first check can have a lot to read, so it runs in a few rounds.
      for (let round = 0; round < 10; round++) {
        const res = await fetch("/api/admin/mailbox/sync", { method: "POST" });
        const data = await res.json();
        if (!res.ok) {
          setMailError(data.error || "Email could not be checked.");
          break;
        }
        setMailbox(data.mailbox);
        if (data.added) {
          await load();
          queryClient.invalidateQueries({ queryKey: ["notifications"] });
        }
        if (!data.more) break;
      }
    } catch {
      setMailError("Email could not be checked. Please try again.");
    } finally {
      syncing.current = false;
      setChecking(false);
    }
  }, [load, queryClient]);

  useEffect(() => {
    const timer = initial ? undefined : setTimeout(load);
    // The bar at the top checks for email on every admin page.
    const arrived = (e: Event) => {
      const { added, mailbox } = (e as CustomEvent).detail;
      setMailbox(mailbox);
      setMailError("");
      if (added) load();
    };
    window.addEventListener(MAIL_EVENT, arrived);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(MAIL_EVENT, arrived);
    };
  }, [load, initial]);

  const shown = CONTACT_FIELDS.filter((f) => !(hidden as string[]).includes(f));
  const showLast = !hidden.includes("lastContact");
  const q = search.trim().toLowerCase();
  const heads: HeadColumn[] = [
    ...shown.map((f) => ({
      id: f,
      label: FIELD_LABELS[f],
      kind: "text" as const,
      value: (r: ContactRow) => r[f] ?? "",
    })),
    ...columns.map((c) => ({
      id: c.id,
      label: c.name,
      kind: "text" as const,
      value: (r: ContactRow) => r.extra[c.id] ?? "",
    })),
    {
      id: "status",
      label: "Status",
      kind: "status",
      value: (r) => STATUS_LABELS[r.status],
    },
    ...(showLast
      ? [
          {
            id: "lastContact",
            label: "Last contact",
            kind: "date" as const,
            value: (r: ContactRow) => r.lastContactAt ?? "",
          },
        ]
      : []),
  ];
  // Only columns that can be seen filter the list.
  const active = heads.filter((h) => describeFilter(filters[h.id] ?? {}));
  const sorter = heads.find((h) => h.id === sort?.id);
  const matching = rows.filter(
    (r) =>
      active.every((h) => passes(h, filters[h.id], r, now)) &&
      (filter === "all" ||
        (filter === "unread"
          ? r.newReplyAt
          : filter === "drafts"
            ? isDraft(r)
            : filter === "scheduled"
              ? r.scheduledAt
              : filter === "undelivered"
                ? r.undeliveredAt
                : filter === "automatic"
                  ? isAutomatic(r)
                  : r.status === filter &&
                    // An email that came back is not waiting for a reply.
                    !(filter === "emailed" && r.undeliveredAt))) &&
      (!q ||
        [
          r.website,
          r.name,
          r.email ?? "",
          r.phone,
          ...columns.map((c) => r.extra[c.id] ?? ""),
        ]
          .join(" ")
          .toLowerCase()
          .includes(q)),
  );
  const found = sorter
    ? [...matching].sort((x, y) => {
        const a = sorter.value(x);
        const b = sorter.value(y);
        // Empty cells stay at the bottom in both directions.
        if (!a || !b) return a ? -1 : b ? 1 : 0;
        const order =
          sorter.kind === "status"
            ? CONTACT_STATUSES.indexOf(x.status) -
              CONTACT_STATUSES.indexOf(y.status)
            : sorter.kind === "date"
              ? Date.parse(a) - Date.parse(b)
              : a.localeCompare(b, "en", {
                  numeric: true,
                  sensitivity: "base",
                });
        return sort?.dir === "down" ? -order : order;
      })
    : filter === "scheduled"
      ? [...matching].sort((x, y) =>
          (x.scheduledAt ?? "").localeCompare(y.scheduledAt ?? ""),
        )
      : [
          ...matching
            .filter((r) => r.newReplyAt)
            .sort((x, y) =>
              (y.newReplyAt ?? "").localeCompare(x.newReplyAt ?? ""),
            ),
          ...matching.filter((r) => !r.newReplyAt),
        ];
  const picked = found.filter((r) => chosen.has(r.id)).map((r) => r.id);
  const unread = rows.filter((r) => r.newReplyAt).length;
  const drafts = rows.filter(isDraft);
  // The one after the open contact, going round to the start of the list.
  const place = rows.findIndex((r) => r.id === openId);
  const others = drafts.filter((r) => r.id !== openId);
  const nextDraft =
    others.find((r) => rows.indexOf(r) > place) ?? others[0] ?? null;

  const inSheet = new Set(rows.map((r) => r.id));
  const path = (
    openId && trail.includes(openId) ? trail : found.map((r) => r.id)
  ).filter((id) => inSheet.has(id));
  const at = openId ? path.indexOf(openId) : -1;
  const stepTo = (way: "back" | "next") => {
    const id = path[way === "next" ? at + 1 : at - 1];
    if (at < 0 || !id) return null;
    return () => {
      setTrail(path);
      setCameFrom(way);
      setOpenId(id);
    };
  };

  const saveCell = async (r: ContactRow, id: string, value: string) => {
    const isField = (CONTACT_FIELDS as string[]).includes(id);
    try {
      const res = await fetch(`/api/admin/contacts/${r.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          details: {
            website: r.website,
            name: r.name,
            email: r.email ?? "",
            phone: r.phone,
            ...(isField ? { [id]: value } : {}),
            extra: isField ? r.extra : { ...r.extra, [id]: value },
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) return data.error || "That was not saved. Try again.";
      setRows((prev) =>
        prev.map((x) =>
          x.id === r.id
            ? {
                ...x,
                name: data.name,
                email: data.email,
                phone: data.phone,
                extra: data.extra,
                undeliveredAt: data.undeliveredAt,
                undeliveredNote: data.undeliveredNote,
              }
            : x,
        ),
      );
    } catch {
      return "Connection problem. Try again.";
    }
  };
  // Someone who has replied needs a personal answer, not a planned email.
  const ready = found
    .filter(
      (r) =>
        chosen.has(r.id) &&
        r.email &&
        isDraft(r) &&
        !r.newReplyAt &&
        !r.undeliveredAt &&
        r.scheduleNote !== REPLIED_FIRST,
    )
    .map((r) => r.id);
  // The chosen drafts, or all that are in view when nothing is chosen.
  const clearable = found
    .filter((r) => isDraft(r) && (!picked.length || chosen.has(r.id)))
    .map((r) => r.id);
  const waiting = found
    .filter((r) => chosen.has(r.id) && r.scheduledAt)
    .map((r) => r.id);
  // Without a choice, text is changed in all planned emails as well.
  const planned = picked.length
    ? waiting
    : rows.filter((r) => r.scheduledAt).map((r) => r.id);

  const stopChosen = async () => {
    try {
      const res = await fetch("/api/admin/contacts/schedule", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: waiting }),
      });
      if (!res.ok) throw new Error();
      const { stopped } = await res.json();
      setNotice({
        text: `${count(stopped, "email")} stopped. The drafts are still here.`,
      });
      setChosen(new Set());
      load();
    } catch {
      setNotice({ text: "The emails were not stopped. Please try again." });
    }
  };
  const visible = found.slice(0, limit);
  const allChosen = found.length > 0 && found.every((r) => chosen.has(r.id));

  const view = (next: View, text = search) => {
    setFilter(next);
    setSearch(text);
    setLimit(PAGE);
    sheetRef.current?.scrollTo({ top: 0 });
    // Rows that are out of sight must never be deleted by accident.
    setChosen(new Set());
    setConfirming(false);
  };

  const setColumnFilter = (id: string, next: ColumnFilter) => {
    setFilters((prev) => ({ ...prev, [id]: next }));
    view(filter);
  };

  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (adding) return;
    if (!draft.website.trim() && !draft.email.trim()) {
      setAddError("Enter a website or an email.");
      siteRef.current?.focus();
      return;
    }
    setAdding(true);
    setAddError("");
    try {
      const res = await fetch("/api/admin/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = await res.json();
      if (!res.ok) {
        setAddError(data.error || "The contact was not added. Try again.");
        return;
      }
      setRows((prev) => [data, ...prev]);
      setDraft(EMPTY);
      setFilters({});
      view("all", "");
      siteRef.current?.focus();
    } catch {
      setAddError("Connection problem. Please try again.");
    } finally {
      setAdding(false);
    }
  };

  const removeChosen = async () => {
    const ids = picked;
    try {
      const res = await fetch("/api/admin/contacts", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });
      if (!res.ok) throw new Error();
      const { removed } = await res.json();
      setRows((prev) => prev.filter((r) => !ids.includes(r.id)));
      setChosen(new Set());
      setNotice({ text: `${count(removed, "contact")} deleted.` });
    } catch {
      setNotice({ text: "The contacts were not deleted. Please try again." });
    } finally {
      setConfirming(false);
    }
  };

  const removeDrafts = async (ids: string[]) => {
    try {
      const res = await fetch("/api/admin/contacts/drafts", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });
      if (!res.ok) throw new Error();
      const { deleted } = await res.json();
      setNotice({ text: `${count(deleted, "draft")} deleted.` });
      view("all", "");
      load();
    } catch {
      setNotice({ text: "The drafts were not deleted. Please try again." });
      setConfirming(false);
    }
  };

  const undoChange = async (changes: DraftChange[]) => {
    try {
      const res = await fetch("/api/admin/contacts/drafts/change", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ undo: changes }),
      });
      if (!res.ok) throw new Error();
      const { changed } = await res.json();
      setNotice({ text: `${count(changed, "email")} back to the old text.` });
    } catch {
      setNotice({
        text: "The old text was not put back. Please try again.",
        undoDrafts: changes,
      });
    }
  };

  const undoImport = async (importId: string) => {
    try {
      const res = await fetch(
        `/api/admin/contacts/import?id=${encodeURIComponent(importId)}`,
        { method: "DELETE" },
      );
      if (!res.ok) throw new Error();
      const { removed } = await res.json();
      setNotice({ text: `${count(removed, "contact")} removed again.` });
      load();
    } catch {
      setNotice({
        text: "The upload could not be undone. Please try again.",
        undo: importId,
      });
    }
  };

  const download = () => {
    const lines = [
      [
        ...CONTACT_FIELDS.map((f) => FIELD_LABELS[f]),
        ...columns.map((c) => c.name),
        "Status",
        "Last contact",
      ],
      ...found.map((r) => [
        r.website,
        r.name,
        r.email ?? "",
        r.phone,
        ...columns.map((c) => r.extra[c.id] ?? ""),
        STATUS_LABELS[r.status],
        r.lastContactAt?.slice(0, 10) ?? "",
      ]),
    ];
    // The mark at the start makes Excel read accented letters correctly.
    const csv =
      "\uFEFF" + lines.map((l) => l.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "HelpDeskXpert contacts.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const confirmDrafts = (
    <>
      <span>
        Delete {count(clearable.length, "draft")}? The contacts stay in the
        list.
      </span>
      <button
        type="button"
        className="ct-btn ct-danger"
        onClick={() => removeDrafts(clearable)}
      >
        Yes, delete {count(clearable.length, "draft")}
      </button>
      <button
        type="button"
        className="ct-btn"
        onClick={() => setConfirming(false)}
      >
        No
      </button>
    </>
  );

  return (
    <div className="adm-content ct-page">
      <div className="ct-top">
        <div>
          <h2 className="ct-title">Contacts</h2>
          <p className="ct-sub">
            {state === "ready" ? count(rows.length, "contact") : "\u00a0"}
          </p>
        </div>
        <div className="ct-actions">
          <button
            type="button"
            className="ct-btn"
            onClick={() => setDialog("templates")}
          >
            Templates
          </button>
          <button
            type="button"
            className="ct-btn"
            onClick={() => setDialog("columns")}
          >
            Columns
          </button>
          <button
            type="button"
            className="ct-btn"
            onClick={download}
            disabled={!found.length}
          >
            Download for Excel
          </button>
          <button
            type="button"
            className="ct-btn ct-main"
            onClick={() => setDialog("import")}
          >
            Upload file
          </button>
        </div>
      </div>

      {mailbox && (
        <p className={`ct-mail ${mailbox.connected ? "ct-mail-on" : ""}`}>
          {mailbox.connected ? (
            <>
              <span>
                <b>{mailbox.email}</b> is connected.{" "}
                {checking
                  ? "Checking for new email…"
                  : mailError ||
                    (mailbox.checkedAt
                      ? `Last checked ${fmtClock(mailbox.checkedAt)}.`
                      : "")}
              </span>
              <button
                type="button"
                className="ct-link"
                disabled={checking}
                onClick={checkMail}
              >
                Check now
              </button>
            </>
          ) : (
            <>
              <span>
                Connect Private Email to send from here and see replies.
              </span>
              <Link className="ct-link" href="/admin/private-email">
                Connect Private Email
              </Link>
            </>
          )}
        </p>
      )}

      <div aria-live="polite">
        {notice && (
          <div className="ct-notice">
            <span>{notice.text}</span>
            {notice.undo && (
              <button
                type="button"
                className="ct-link"
                onClick={() => undoImport(notice.undo as string)}
              >
                Undo this upload
              </button>
            )}
            {notice.undoDrafts && (
              <button
                type="button"
                className="ct-link"
                onClick={() => undoChange(notice.undoDrafts as DraftChange[])}
              >
                Undo this change
              </button>
            )}
            <button
              type="button"
              className="ct-link"
              onClick={() => setNotice(null)}
            >
              OK
            </button>
          </div>
        )}
      </div>

      <div className="ct-filters">
        {(
          [
            "all",
            "unread",
            "automatic",
            "drafts",
            "scheduled",
            "undelivered",
            ...CONTACT_STATUSES,
          ] as const
        ).map((s) => (
          <button
            key={s}
            type="button"
            className={`ct-filter ${
              s === "unread" && unread ? "ct-filter-new" : ""
            }`}
            aria-pressed={filter === s}
            onClick={() => view(s)}
          >
            {s === "all"
              ? "All"
              : s === "unread"
                ? "New replies"
                : s === "automatic"
                  ? "Automatic replies"
                  : s === "drafts"
                    ? "Drafts ready"
                    : s === "scheduled"
                      ? "Scheduled"
                      : s === "undelivered"
                        ? "Undelivered"
                        : s === "emailed"
                          ? "Emailed, no reply"
                          : STATUS_LABELS[s]}{" "}
            <b>
              {num(
                s === "all"
                  ? rows.length
                  : s === "unread"
                    ? unread
                    : s === "automatic"
                      ? rows.filter(isAutomatic).length
                      : s === "drafts"
                        ? drafts.length
                        : s === "scheduled"
                          ? rows.filter((r) => r.scheduledAt).length
                          : s === "undelivered"
                            ? rows.filter((r) => r.undeliveredAt).length
                            : s === "emailed"
                              ? rows.filter(
                                  (r) => r.status === s && !r.undeliveredAt,
                                ).length
                              : rows.filter((r) => r.status === s).length,
              )}
            </b>
          </button>
        ))}
      </div>

      <input
        type="search"
        className="ct-input ct-search"
        placeholder="Search website, name, email or phone"
        aria-label="Search contacts"
        value={search}
        onChange={(e) => view(filter, e.target.value)}
      />

      <form className="ct-add" onSubmit={add} noValidate>
        {CONTACT_FIELDS.map((f) => (
          <input
            key={f}
            ref={f === "website" ? siteRef : undefined}
            className="ct-input"
            placeholder={f === "website" ? "New website" : FIELD_LABELS[f]}
            aria-label={FIELD_LABELS[f]}
            aria-describedby="ct-add-error"
            autoComplete="off"
            value={draft[f]}
            onChange={(e) => {
              setDraft({ ...draft, [f]: e.target.value });
              setAddError("");
            }}
          />
        ))}
        <button type="submit" className="ct-btn ct-dark" disabled={adding}>
          Add
        </button>
      </form>
      <p id="ct-add-error" className="ct-error" role="alert">
        {addError}
      </p>

      {filter === "drafts" && !picked.length && clearable.length > 0 && (
        <div className="ct-active">
          {confirming === "drafts" ? (
            confirmDrafts
          ) : (
            <>
              <button
                type="button"
                className="ct-btn"
                onClick={() => setDialog("change")}
              >
                Change text in all drafts
              </button>
              <button
                type="button"
                className="ct-btn"
                onClick={() => setConfirming("drafts")}
              >
                Clear {clearable.length > 1 ? "all " : ""}
                {count(clearable.length, "draft")}
              </button>
            </>
          )}
        </div>
      )}

      {picked.length > 0 && (
        <div className="ct-chosen">
          <span>{num(picked.length)} selected</span>
          {confirming === "drafts" ? (
            confirmDrafts
          ) : confirming ? (
            <>
              <span>Delete them and their history for good?</span>
              <button
                type="button"
                className="ct-btn ct-danger"
                onClick={removeChosen}
              >
                Yes, delete {count(picked.length, "contact")}
              </button>
              <button
                type="button"
                className="ct-btn"
                onClick={() => setConfirming(false)}
              >
                No
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="ct-btn"
                onClick={() =>
                  setDialog(templates.length ? "use" : "templates")
                }
              >
                Write from template
              </button>
              {ready.length > 0 && (
                <button
                  type="button"
                  className="ct-btn ct-main"
                  onClick={() => setDialog("schedule")}
                >
                  Schedule {num(ready.length)}{" "}
                  {ready.length === 1 ? "email" : "emails"}
                </button>
              )}
              {waiting.length > 0 && (
                <button type="button" className="ct-btn" onClick={stopChosen}>
                  Stop {num(waiting.length)} scheduled
                </button>
              )}
              {clearable.length + waiting.length > 0 && (
                <button
                  type="button"
                  className="ct-btn"
                  onClick={() => setDialog("change")}
                >
                  Change text
                </button>
              )}
              {clearable.length > 0 && (
                <button
                  type="button"
                  className="ct-btn"
                  onClick={() => setConfirming("drafts")}
                >
                  Delete {count(clearable.length, "draft")}
                </button>
              )}
              <button
                type="button"
                className="ct-btn"
                onClick={() => setConfirming("contacts")}
              >
                Delete {count(picked.length, "contact")}
              </button>
              <button
                type="button"
                className="ct-btn"
                onClick={() => setChosen(new Set())}
              >
                Unselect
              </button>
            </>
          )}
        </div>
      )}

      {active.length > 0 && (
        <div className="ct-active" aria-live="polite">
          <span>
            {num(found.length)} of {num(rows.length)}
          </span>
          {active.map((h) => (
            <button
              key={h.id}
              type="button"
              className="ct-chip"
              aria-label={`Remove filter ${h.label}: ${describeFilter(filters[h.id])}`}
              onClick={() => setColumnFilter(h.id, {})}
            >
              <b>{h.label}</b> {describeFilter(filters[h.id])}
              <span aria-hidden="true">×</span>
            </button>
          ))}
          <button
            type="button"
            className="ct-link"
            onClick={() => {
              setFilters({});
              view(filter);
            }}
          >
            Clear all
          </button>
        </div>
      )}

      <div
        ref={sheetRef}
        className="ct-sheet"
        role="region"
        aria-label="Contact list"
        tabIndex={0}
        onScroll={(e) => {
          const box = e.currentTarget;
          // The next rows come in by themselves near the end of the list.
          if (
            found.length > limit &&
            box.scrollHeight - box.scrollTop - box.clientHeight < 600
          )
            setLimit(limit + PAGE);
        }}
      >
        {state === "loading" ? (
          <p className="ct-empty">Loading…</p>
        ) : state === "failed" ? (
          <p className="ct-empty">
            The list could not be opened.{" "}
            <button
              type="button"
              className="ct-link"
              onClick={() => {
                setState("loading");
                load();
              }}
            >
              Try again
            </button>
          </p>
        ) : !rows.length ? (
          <p className="ct-empty">
            No contacts yet. Add one above, or upload an Excel file.
          </p>
        ) : (
          <table>
            <thead>
              <tr>
                <th className="ct-tick">
                  <input
                    type="checkbox"
                    aria-label={`Select all ${num(found.length)}`}
                    checked={allChosen}
                    onChange={() => {
                      setConfirming(false);
                      setChosen(
                        allChosen ? new Set() : new Set(found.map((r) => r.id)),
                      );
                    }}
                  />
                </th>
                {heads.map((h) => {
                  const dir = sort?.id === h.id ? sort.dir : null;
                  return (
                    <th
                      key={h.id}
                      className={h.id === "website" ? "ct-site" : ""}
                      aria-sort={
                        dir
                          ? dir === "up"
                            ? "ascending"
                            : "descending"
                          : undefined
                      }
                    >
                      <ColumnMenu
                        label={h.label}
                        kind={h.kind}
                        cells={() =>
                          h.kind === "status"
                            ? CONTACT_STATUSES.map((x) => STATUS_LABELS[x])
                            : rows.map(h.value)
                        }
                        filter={filters[h.id] ?? {}}
                        sort={dir}
                        onFilter={(next) => setColumnFilter(h.id, next)}
                        onSort={(next) => {
                          setSort(next ? { id: h.id, dir: next } : null);
                          sheetRef.current?.scrollTo({ top: 0 });
                        }}
                      />
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {!found.length && (
                <tr>
                  <td colSpan={heads.length + 1} className="ct-empty">
                    No contacts match.
                  </td>
                </tr>
              )}
              {visible.map((r) => (
                <tr key={r.id} className={r.newReplyAt ? "ct-unread" : ""}>
                  <td className="ct-tick">
                    <input
                      type="checkbox"
                      aria-label={`Select ${r.website || r.email}`}
                      checked={chosen.has(r.id)}
                      onChange={() => {
                        const next = new Set(chosen);
                        if (!next.delete(r.id)) next.add(r.id);
                        setChosen(next);
                        setConfirming(false);
                      }}
                    />
                  </td>
                  {shown.map((f) => (
                    <td
                      key={f}
                      className={
                        f === "website"
                          ? "ct-site"
                          : f === "phone"
                            ? "ct-nowrap"
                            : ""
                      }
                    >
                      {f === "website" ? (
                        <>
                          <button
                            type="button"
                            className="ct-open"
                            title={r.website || r.email || undefined}
                            onClick={() => {
                              setTrail(found.map((x) => x.id));
                              setCameFrom(null);
                              setOpenId(r.id);
                            }}
                          >
                            {r.website || r.email}
                          </button>
                          {r.newReplyAt && (
                            <span className="ct-reply-tag">New reply</span>
                          )}
                          {r.undeliveredAt && (
                            <span
                              className="ct-draft-tag ct-failed-tag"
                              title={r.undeliveredNote}
                            >
                              Undelivered
                            </span>
                          )}
                          {isDraft(r) && (
                            <span
                              className={`ct-draft-tag ${
                                hasFailed(r) ? "ct-failed-tag" : ""
                              }`}
                            >
                              {hasFailed(r)
                                ? "Not sent"
                                : r.followUpAt === r.draftAt
                                  ? "Follow-up ready"
                                  : "Draft ready"}
                            </span>
                          )}
                          {isAutomatic(r) && (
                            <span
                              className="ct-draft-tag ct-auto-tag"
                              title="Sent by their system, not by a person"
                            >
                              Automatic reply
                            </span>
                          )}
                          {r.scheduledAt && (
                            <span className="ct-draft-tag ct-time-tag">
                              {fmtSchedule(r.scheduledAt)}
                            </span>
                          )}
                        </>
                      ) : (
                        <Cell
                          value={r[f] ?? ""}
                          label={`${FIELD_LABELS[f]}, ${r.website || r.email}`}
                          onSave={(v) => saveCell(r, f, v)}
                        />
                      )}
                    </td>
                  ))}
                  {columns.map((c) => (
                    <td key={c.id}>
                      <Cell
                        value={r.extra[c.id] ?? ""}
                        label={`${c.name}, ${r.website || r.email}`}
                        onSave={(v) => saveCell(r, c.id, v)}
                      />
                    </td>
                  ))}
                  <td>
                    <span className={`ct-status ct-${r.status}`}>
                      {STATUS_LABELS[r.status]}
                    </span>
                  </td>
                  {showLast && (
                    <td className="ct-nowrap">
                      {r.lastContactAt ? fmtDay(r.lastContactAt) : ""}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {state === "ready" && found.length > limit && (
        <button
          type="button"
          className="ct-btn ct-more"
          onClick={() => setLimit(limit + PAGE)}
        >
          Show more ({num(found.length - limit)} left)
        </button>
      )}

      {dialog === "import" && (
        <ImportDialog
          columns={columns}
          onClose={() => setDialog(null)}
          onDone={(added, saved, importId) => {
            setDialog(null);
            setNotice({
              text: [
                added && `${count(added, "new contact")} added.`,
                saved && `${count(saved, "draft")} saved.`,
              ]
                .filter(Boolean)
                .join(" "),
              undo: importId,
            });
            setFilters({});
            view("all", "");
            load();
          }}
        />
      )}
      {dialog === "templates" && (
        <TemplatesDialog
          templates={templates}
          followUp={followUp}
          columns={columns}
          onChange={(next) => {
            setTemplates(next.templates);
            setFollowUp(next.followUp);
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "use" && (
        <UseTemplateDialog
          ids={picked}
          templates={templates}
          onClose={() => setDialog(null)}
          onDone={(written) => {
            setDialog(null);
            setNotice({ text: `${count(written, "draft")} written.` });
            view("drafts", "");
            load();
          }}
        />
      )}
      {dialog === "change" && (
        <ChangeTextDialog
          drafts={clearable}
          scheduled={planned}
          onClose={() => setDialog(null)}
          onDone={(changed, changes) => {
            setDialog(null);
            setNotice({
              text: `Text changed in ${count(changed, "email")}.`,
              undoDrafts: changes,
            });
            load();
          }}
        />
      )}
      {dialog === "schedule" && (
        <ScheduleDialog
          ids={ready}
          onClose={() => setDialog(null)}
          onDone={(scheduled) => {
            setDialog(null);
            setNotice({ text: `${count(scheduled, "email")} scheduled.` });
            view("scheduled", "");
            load();
          }}
        />
      )}
      {dialog === "columns" && (
        <ColumnsDialog
          columns={columns}
          hidden={hidden}
          onChange={(next) => {
            setColumns(next.columns);
            setHidden(next.hidden);
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {openId && (
        <ContactPanel
          key={openId}
          templates={templates}
          id={openId}
          columns={columns}
          mailbox={mailbox?.connected ? mailbox.email : null}
          nextDraft={
            nextDraft && {
              label: nextDraft.website || nextDraft.email || "",
              left: others.length,
              open: () => {
                setCameFrom(null);
                setOpenId(nextDraft.id);
              },
            }
          }
          steps={
            at < 0
              ? null
              : {
                  place: at + 1,
                  total: path.length,
                  back: stepTo("back"),
                  next: stepTo("next"),
                  from: cameFrom,
                }
          }
          onClose={closePanel}
          onChange={(c) =>
            setRows((prev) =>
              prev.map((r) => (r.id === c.id ? { ...r, ...c } : r)),
            )
          }
          onDelete={(id) => {
            setRows((prev) => prev.filter((r) => r.id !== id));
            closePanel();
          }}
        />
      )}
    </div>
  );
}
