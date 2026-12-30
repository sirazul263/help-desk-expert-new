import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import ReplyCount from "./ReplyCount";

export default async function AdminSidebar() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") redirect("/login");

  return (
    <aside className="adm-sidebar">
      <div className="adm-sidebar-logo">
        <Link href="/">
          <div className="adm-brand">
            <span className="adm-brand-main">HelpDesk</span>
            <span className="adm-brand-accent">Xpert</span>
          </div>
        </Link>
        <small>Admin Panel</small>
      </div>

      <div className="adm-nav-section">
        <div className="adm-nav-label">User</div>
        <Link href="/admin" className="adm-nav-item">
          <svg viewBox="0 0 24 24">
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
            <rect x="14" y="14" width="7" height="7" rx="1" />
          </svg>
          <span>Dashboard</span>
        </Link>
        <Link href="/admin/invoices" className="adm-nav-item">
          <svg viewBox="0 0 24 24">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
          </svg>
          <span>Invoices</span>
        </Link>
        <Link href="/admin/users" className="adm-nav-item">
          <svg viewBox="0 0 24 24">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
          <span>Users</span>
        </Link>
      </div>

      <div className="adm-nav-section">
        <div className="adm-nav-label">Customers</div>
        <Link href="/admin/customers" className="adm-nav-item">
          <svg viewBox="0 0 24 24">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
          </svg>
          <span>Customers</span>
        </Link>
        <Link href="/admin/chat" className="adm-nav-item">
          <svg viewBox="0 0 24 24">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
          <span>Chat</span>
        </Link>
        <Link href="/admin/screen-share" className="adm-nav-item">
          <svg viewBox="0 0 24 24">
            <rect x="2" y="3" width="20" height="14" rx="2" />
            <path d="M8 21h8M12 17v4" />
            <path d="M10 10l5-3-5-3v6z" />
          </svg>
          <span>Screen Share</span>
        </Link>
        <Link href="/admin/consultations" className="adm-nav-item">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
            <line x1="8" y1="14" x2="8" y2="14" />
            <line x1="12" y1="14" x2="12" y2="14" />
            <line x1="16" y1="14" x2="16" y2="14" />
          </svg>
          <span>Consultations</span>
        </Link>
        <Link href="/admin/contacts" className="adm-nav-item">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <line x1="3" y1="10" x2="21" y2="10" />
            <line x1="3" y1="15" x2="21" y2="15" />
            <line x1="10" y1="4" x2="10" y2="20" />
          </svg>
          <span>Contacts</span>
          <ReplyCount />
        </Link>
        <Link href="/admin/weekly" className="adm-nav-item">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="5" y1="20" x2="5" y2="12" />
            <line x1="12" y1="20" x2="12" y2="4" />
            <line x1="19" y1="20" x2="19" y2="9" />
          </svg>
          <span>Weekly results</span>
        </Link>
        <Link href="/admin/google-meet" className="adm-nav-item">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="2" y="6" width="13" height="12" rx="2" />
            <path d="M15 10.5l6-3.5v10l-6-3.5z" />
          </svg>
          <span>Google Meet</span>
        </Link>
      </div>

      <div className="adm-nav-section">
        <div className="adm-nav-label">Emails</div>
        <Link href="/admin/emails" className="adm-nav-item">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="2" y="4" width="20" height="16" rx="2" />
            <polyline points="2,4 12,13 22,4" />
          </svg>
          <span>Sent Emails</span>
        </Link>
        <Link href="/admin/private-email" className="adm-nav-item">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
          <span>Private Email</span>
        </Link>
        <Link href="/admin/emails/promotional" className="adm-nav-item">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
          </svg>
          <span>Promotional</span>
        </Link>
      </div>

      <div className="adm-sidebar-footer">
        <div className="adm-user-name">{session.user.name}</div>
        <div className="adm-user-email">{session.user.email}</div>
        <form
          action={async () => {
            "use server";
            const { signOut } = await import("@/lib/auth");
            await signOut({ redirect: false });
            redirect("/login");
          }}
        >
          <button type="submit" className="adm-logout-btn">
            Sign out
          </button>
        </form>
      </div>
    </aside>
  );
}
