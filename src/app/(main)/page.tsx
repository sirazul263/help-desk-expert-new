import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import JsonLd from "@/components/JsonLd";
import HomeContent from "./_HomeContent";

export const metadata: Metadata = {
  // absolute: the layout would otherwise add "| HelpDeskXpert" a second time
  title: {
    absolute: "HelpDeskXpert — Customer Support for Shopify & Online Stores",
  },
  description:
    "Customer support for Shopify and online stores. We answer customer emails, handle returns and refunds, and help with PayPal and Klarna disputes, including on weekends and holidays.",
  alternates: { canonical: "/" },
  openGraph: {
    images: [{ url: "/img/share-card.png", width: 1200, height: 630 }],
    title: "HelpDeskXpert — Customer Support for Shopify & Online Stores",
    description:
      "Customer support for Shopify and online stores. We answer customer emails, handle returns and refunds, and help with PayPal and Klarna disputes, including on weekends and holidays.",
    url: "/",
  },
};

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "HelpDeskXpert",
  url: "https://www.helpdeskxpert.com",
  description:
    "Customer support for Shopify and online stores. We answer customer emails, handle returns and refunds, and help with PayPal and Klarna disputes, including on weekends and holidays.",
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "sales",
    email: "contact@helpdeskxpert.com",
  },
  sameAs: [
    "https://web.facebook.com/HelpDeskXpert",
    "https://www.linkedin.com/company/help-desk-xpert",
  ],
};

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "HelpDeskXpert",
  url: "https://www.helpdeskxpert.com",
};

export default async function HomePage() {
  const session = await auth();
  const userId = session?.user?.id;

  const [reviews, existingReview] = await Promise.all([
    prisma.review.findMany({
      where: { isPublished: true },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        rating: true,
        quote: true,
        role: true,
        createdAt: true,
        user: { select: { firstName: true, lastName: true, image: true } },
      },
    }),
    userId
      ? prisma.review.findFirst({ where: { userId }, select: { id: true } })
      : null,
  ]);

  return (
    <>
      <JsonLd data={organizationSchema} />
      <JsonLd data={websiteSchema} />
      <HomeContent
        reviews={reviews.map((r) => ({
          ...r,
          createdAt: r.createdAt.toISOString(),
        }))}
        isLoggedIn={!!userId}
        hasReviewed={!!existingReview}
      />
    </>
  );
}
