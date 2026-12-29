import type { Metadata } from "next";

// The page itself is a client component, which cannot export metadata.
export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "The terms that apply when you use the HelpDeskXpert website and customer support services.",
  alternates: { canonical: "/terms-of-service" },
  openGraph: {
    images: [{ url: "/img/share-card.png", width: 1200, height: 630 }],
    title: "Terms of Service | HelpDeskXpert",
    description:
      "The terms that apply when you use the HelpDeskXpert website and customer support services.",
    url: "/terms-of-service",
  },
};

export default function TermsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
