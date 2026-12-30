import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { LogOut } from "lucide-react";
import AdminNav from "./AdminNav";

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

      <AdminNav />

      <div className="adm-sidebar-footer">
        <div className="adm-user-name">{session.user.name}</div>
        <div className="adm-user-email">{session.user.email}</div>
        <Link href="/admin/change-password" className="adm-password-link">
          Change password
        </Link>
        <form
          action={async () => {
            "use server";
            const { signOut } = await import("@/lib/auth");
            await signOut({ redirect: false });
            redirect("/login");
          }}
        >
          <button type="submit" className="adm-logout-btn">
            <LogOut aria-hidden="true" />
            Sign out
          </button>
        </form>
      </div>
    </aside>
  );
}
