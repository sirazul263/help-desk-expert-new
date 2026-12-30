import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import FaqContent from "./_FaqContent";
import { faqSections } from "./faqData";

export const metadata: Metadata = {
  title: "Customer Support Outsourcing FAQ",
  description:
    "Answers to common questions about customer support for online stores: getting started, returns, refunds, payment disputes, tools and pricing.",
  alternates: { canonical: "/faq" },
  openGraph: {
    images: [{ url: "/img/share-card.png", width: 1200, height: 630 }],
    title: "Customer Support Outsourcing FAQ | HelpDeskXpert",
    description:
      "How HelpDeskXpert supports online stores, from the first call to billing.",
    url: "/faq",
  },
};

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqSections.flatMap((section) =>
    section.items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  ),
};

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: "https://www.helpdeskxpert.com" },
    { "@type": "ListItem", position: 2, name: "FAQ", item: "https://www.helpdeskxpert.com/faq" },
  ],
};

export default function FaqPage() {
  return (
    <>
      <JsonLd data={faqSchema} />
      <JsonLd data={breadcrumbSchema} />
      <FaqContent />
    </>
  );
}
