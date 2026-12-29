import type { Metadata } from "next";

// The page itself is a client component, which cannot export metadata.
export const metadata: Metadata = {
  title: "Cookie Policy",
  description:
    "Which cookies the HelpDeskXpert website uses, what they do, and how to accept or turn them off.",
  alternates: { canonical: "/cookie-policy" },
  openGraph: {
    images: [{ url: "/img/share-card.png", width: 1200, height: 630 }],
    title: "Cookie Policy | HelpDeskXpert",
    description:
      "Which cookies the HelpDeskXpert website uses, what they do, and how to accept or turn them off.",
    url: "/cookie-policy",
  },
};

export default function CookiePolicyLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
