"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import {
  CONTACT_STATUSES,
  ContactRow,
  ContactStatus,
  csvCell,
  FIELD_LABELS,
  CONTACT_FIELDS,
  STATUS_LABELS,
} from "@/lib/contactTypes";
import ImportDialog from "./_ImportDialog";
import ContactPanel from "./_ContactPanel";

const PAGE = 100;
const EMPTY = { website: "", name: "", email: "", phone: "" };

const bn = (n: number) => n.toLocaleString("bn-BD");

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

function fmtDay(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  if (sameDay(d, today)) return "আজ";
  return d.toLocaleDateString("bn-BD", {
    day: "numeric",
    month: "short",
    ...(d.getFullYear() === today.getFullYear() ? {} : { year: "numeric" }),
  });
}

export default function ContactsPage() {
  const [rows, setRows] = useState<ContactRow[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [filter, setFilter] = useState<ContactStatus | "all">("all");
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [draft, setDraft] = useState(EMPTY);
  const [addError, setAddError] = useState("");
  const [adding, setAdding] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [notice, setNotice] = useState<{ text: string; undo?: string } | null>(
    null,
  );
  const siteRef = useRef<HTMLInputElement>(null);

  const load = useCallback(
    () =>
      fetch("/api/admin/contacts")
        .then((r) => {
          if (!r.ok) throw new Error(String(r.status));
          return r.json();
        })
        .then((data) => {
          setRows(data);
          setState("ready");
        })
        .catch(() => setState("failed")),
    [],
  );

  useEffect(() => {
    load();
  }, [load]);

  const q = search.trim().toLowerCase();
  const found = rows.filter(
    (r) =>
      (filter === "all" || r.status === filter) &&
      (!q ||
        [r.website, r.name, r.email ?? "", r.phone]
          .join(" ")
          .toLowerCase()
          .includes(q)),
  );

  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (adding) return;
    if (!draft.website.trim() && !draft.email.trim()) {
      setAddError("ওয়েবসাইট বা ইমেইল, অন্তত একটা লিখুন।");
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
        setAddError(data.error || "যোগ করা যায়নি। আবার চেষ্টা করুন।");
        return;
      }
      setRows((prev) => [data, ...prev]);
      setDraft(EMPTY);
      setFilter("all");
      setSearch("");
      siteRef.current?.focus();
    } catch {
      setAddError("সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setAdding(false);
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
      setNotice({ text: `${bn(removed)}টা কনটাক্ট তালিকা থেকে সরানো হয়েছে।` });
      load();
    } catch {
      setNotice({
        text: "ফেরত নেওয়া যায়নি। আবার চেষ্টা করুন।",
        undo: importId,
      });
    }
  };

  const download = () => {
    const lines = [
      [...CONTACT_FIELDS.map((f) => FIELD_LABELS[f]), "অবস্থা", "শেষ যোগাযোগ"],
      ...found.map((r) => [
        r.website,
        r.name,
        r.email ?? "",
        r.phone,
        STATUS_LABELS[r.status],
        r.lastContactAt?.slice(0, 10) ?? "",
      ]),
    ];
    // The mark at the start makes Excel read Bangla correctly.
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

  return (
    <div className="adm-content ct-page" lang="bn">
      <div className="ct-top">
        <div>
          <h2 className="ct-title">কনটাক্ট লিস্ট</h2>
          <p className="ct-sub">
            {state === "ready" ? `মোট ${bn(rows.length)}টা কনটাক্ট` : "\u00a0"}
          </p>
        </div>
        <div className="ct-actions">
          <button
            type="button"
            className="ct-btn"
            onClick={download}
            disabled={!found.length}
          >
            Excel-এ নামান
          </button>
          <button
            type="button"
            className="ct-btn ct-main"
            onClick={() => setImporting(true)}
          >
            ফাইল আপলোড
          </button>
        </div>
      </div>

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
                এই আপলোড ফেরত নিন
              </button>
            )}
            <button
              type="button"
              className="ct-link"
              onClick={() => setNotice(null)}
            >
              ঠিক আছে
            </button>
          </div>
        )}
      </div>

      <div className="ct-filters">
        {(["all", ...CONTACT_STATUSES] as const).map((s) => (
          <button
            key={s}
            type="button"
            className="ct-filter"
            aria-pressed={filter === s}
            onClick={() => {
              setFilter(s);
              setLimit(PAGE);
            }}
          >
            {s === "all" ? "সব" : STATUS_LABELS[s]}{" "}
            <b>
              {bn(
                s === "all"
                  ? rows.length
                  : rows.filter((r) => r.status === s).length,
              )}
            </b>
          </button>
        ))}
      </div>

      <input
        type="search"
        className="ct-input ct-search"
        placeholder="সাইট, নাম, ইমেইল বা ফোন খুঁজুন"
        aria-label="কনটাক্ট খুঁজুন"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setLimit(PAGE);
        }}
      />

      <form className="ct-add" onSubmit={add} noValidate>
        {CONTACT_FIELDS.map((f) => (
          <input
            key={f}
            ref={f === "website" ? siteRef : undefined}
            className="ct-input"
            placeholder={f === "website" ? "নতুন ওয়েবসাইট" : FIELD_LABELS[f]}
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
          যোগ করুন
        </button>
      </form>
      <p id="ct-add-error" className="ct-error" role="alert">
        {addError}
      </p>

      <div className="ct-sheet">
        {state === "loading" ? (
          <p className="ct-empty">খুলছে…</p>
        ) : state === "failed" ? (
          <p className="ct-empty">
            তালিকা খোলা যায়নি।{" "}
            <button
              type="button"
              className="ct-link"
              onClick={() => {
                setState("loading");
                load();
              }}
            >
              আবার চেষ্টা করুন
            </button>
          </p>
        ) : !rows.length ? (
          <p className="ct-empty">
            এখনো কেউ নেই। উপরে একজন যোগ করুন, বা Excel ফাইল আপলোড করুন।
          </p>
        ) : !found.length ? (
          <p className="ct-empty">এখানে কেউ মেলেনি।</p>
        ) : (
          <table>
            <thead>
              <tr>
                {CONTACT_FIELDS.map((f) => (
                  <th key={f}>{FIELD_LABELS[f]}</th>
                ))}
                <th>অবস্থা</th>
                <th>শেষ যোগাযোগ</th>
              </tr>
            </thead>
            <tbody>
              {found.slice(0, limit).map((r) => (
                <tr key={r.id}>
                  <td>
                    <button
                      type="button"
                      className="ct-open"
                      onClick={() => setOpenId(r.id)}
                    >
                      {r.website || r.email}
                    </button>
                  </td>
                  <td>{r.name}</td>
                  <td>{r.email}</td>
                  <td className="ct-nowrap">{r.phone}</td>
                  <td>
                    <span className={`ct-status ct-${r.status}`}>
                      {STATUS_LABELS[r.status]}
                    </span>
                  </td>
                  <td className="ct-nowrap">
                    {r.lastContactAt ? fmtDay(r.lastContactAt) : ""}
                  </td>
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
          আরও দেখান ({bn(found.length - limit)}টা বাকি)
        </button>
      )}

      {importing && (
        <ImportDialog
          onClose={() => setImporting(false)}
          onDone={(added, importId) => {
            setImporting(false);
            setNotice({
              text: `${bn(added)}টা নতুন কনটাক্ট যোগ হয়েছে।`,
              undo: importId,
            });
            setFilter("all");
            setSearch("");
            load();
          }}
        />
      )}
      {openId && (
        <ContactPanel
          key={openId}
          id={openId}
          onClose={() => setOpenId(null)}
          onChange={(c) =>
            setRows((prev) =>
              prev.map((r) => (r.id === c.id ? { ...r, ...c } : r)),
            )
          }
          onDelete={(id) => {
            setRows((prev) => prev.filter((r) => r.id !== id));
            setOpenId(null);
          }}
        />
      )}
    </div>
  );
}
