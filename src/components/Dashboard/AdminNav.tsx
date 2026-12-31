"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookUser,
  CalendarCheck,
  ChartColumn,
  CirclePlay,
  LayoutDashboard,
  LucideIcon,
  Mail,
  Megaphone,
  MessagesSquare,
  ReceiptText,
  ScreenShare,
  Send,
  Store,
  UsersRound,
  Video,
} from "lucide-react";
import ReplyCount from "./ReplyCount";

const SECTIONS: { label: string; items: [string, string, LucideIcon][] }[] = [
  {
    label: "User",
    items: [
      ["/admin", "Dashboard", LayoutDashboard],
      ["/admin/invoices", "Invoices", ReceiptText],
      ["/admin/users", "Users", UsersRound],
    ],
  },
  {
    label: "Customers",
    items: [
      ["/admin/customers", "Customers", Store],
      ["/admin/chat", "Chat", MessagesSquare],
      ["/admin/screen-share", "Screen Share", ScreenShare],
      ["/admin/consultations", "Consultations", CalendarCheck],
      ["/admin/contacts", "Contacts", BookUser],
      ["/admin/weekly", "Weekly results", ChartColumn],
      ["/admin/video-views", "Video views", CirclePlay],
      ["/admin/google-meet", "Google Meet", Video],
    ],
  },
  {
    label: "Emails",
    items: [
      ["/admin/emails", "Sent Emails", Send],
      ["/admin/private-email", "Private Email", Mail],
      ["/admin/emails/promotional", "Promotional", Megaphone],
    ],
  },
];

const HREFS = SECTIONS.flatMap((s) => s.items.map(([href]) => href));

export default function AdminNav() {
  const pathname = usePathname();
  // The longest match, so a page inside another one marks only itself.
  const current = HREFS.filter(
    (h) => pathname === h || (h !== "/admin" && pathname.startsWith(`${h}/`)),
  ).sort((a, b) => b.length - a.length)[0];

  return (
    // Not a <nav>: the website styles that element for its own menu.
    <div className="adm-nav" role="navigation" aria-label="Admin">
      {SECTIONS.map(({ label, items }) => (
        <div key={label} className="adm-nav-section">
          <div className="adm-nav-label">{label}</div>
          {items.map(([href, name, Icon]) => (
            <Link
              key={href}
              href={href}
              title={name}
              aria-label={name}
              className={`adm-nav-item ${href === current ? "active" : ""}`}
              aria-current={href === current ? "page" : undefined}
            >
              <Icon aria-hidden="true" />
              <span>{name}</span>
              {href === "/admin/contacts" && <ReplyCount />}
            </Link>
          ))}
        </div>
      ))}
    </div>
  );
}
