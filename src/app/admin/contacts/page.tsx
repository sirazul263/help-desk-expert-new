import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { loadContactList } from "@/lib/contactList";
import Contacts from "./_Contacts";

async function List() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") redirect("/login");
  // The list comes with the page, which saves the browser a second request.
  // If that fails, the browser asks for it again and shows what went wrong.
  const data = await loadContactList().catch((e) => {
    console.error("Contacts could not be loaded:", e);
    return null;
  });
  return <Contacts initial={data && JSON.parse(JSON.stringify(data))} />;
}

export default function ContactsPage() {
  return (
    <Suspense
      fallback={
        <div className="adm-content ct-page">
          <h2 className="ct-title">Contacts</h2>
          <p className="ct-sub">Loading…</p>
        </div>
      }
    >
      <List />
    </Suspense>
  );
}
