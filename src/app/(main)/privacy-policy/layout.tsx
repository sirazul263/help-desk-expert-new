import type { Metadata } from "next";

// The page itself is a client component, which cannot export metadata.
export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How HelpDeskXpert collects, uses and protects your personal information, and the choices you have.",
  alternates: { canonical: "/privacy-policy" },
  openGraph: {
    images: [{ url: "/img/share-card.png", width: 1200, height: 630 }],
    title: "Privacy Policy | HelpDeskXpert",
    description:
      "How HelpDeskXpert collects, uses and protects your personal information, and the choices you have.",
    url: "/privacy-policy",
  },
};

export default function PrivacyPolicyLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
