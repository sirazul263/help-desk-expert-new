import { auth } from "@/lib/auth";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import Analytics from "@/components/Analytics";
import CookieBanner from "@/components/CookieBanner";

export default async function MainLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();

  const user = session?.user
    ? {
        name: session.user.name ?? undefined,
        image: session.user.image ?? undefined,
        role: session.user.role,
      }
    : null;

  return (
    <main>
      <Navbar user={user} />
      {children}
      <Footer />
      {/* Live chat (components/ChatWidget) is hidden for now; visitors use WhatsApp. */}
      <WhatsAppButton />
      <Analytics />
      <CookieBanner />
    </main>
  );
}
