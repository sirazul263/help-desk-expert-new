import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import HowItWorksContent from "./_HowItWorksContent";

export const metadata: Metadata = {
  title: "How Outsourced Customer Support Works",
  description:
    "How outsourcing your customer support works, step by step: a first call, a clear plan, learning your store, and answering your customers.",
  alternates: { canonical: "/how-it-works" },
  openGraph: {
    images: [{ url: "/img/share-card.png", width: 1200, height: 630 }],
    title: "How Outsourced Customer Support Works | HelpDeskXpert",
    description:
      "From first call to live support, step by step. See the four steps we follow to start answering your customers.",
    url: "/how-it-works",
  },
};

const howItWorksSchema = {
  "@context": "https://schema.org",
  "@type": "HowTo",
  name: "How to Get Started with HelpDeskXpert",
  description:
    "Four steps from the first call to live customer support for your online store.",
  step: [
    {
      "@type": "HowToStep",
      position: 1,
      name: "Book a Discovery Call",
      text: "A 30-minute call to understand your store, your customers and the tools you use.",
    },
    {
      "@type": "HowToStep",
      position: 2,
      name: "We Agree on a Plan",
      text: "We decide together what we handle and what comes to you.",
    },
    {
      "@type": "HowToStep",
      position: 3,
      name: "We Learn Your Store",
      text: "We learn your products, policies and tone of voice.",
    },
    {
      "@type": "HowToStep",
      position: 4,
      name: "Go Live & Stay in Touch",
      text: "We start answering your customers and send you regular updates on what they are asking.",
    },
  ],
};

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: "https://www.helpdeskxpert.com" },
    { "@type": "ListItem", position: 2, name: "How It Works", item: "https://www.helpdeskxpert.com/how-it-works" },
  ],
};

export default function HowItWorksPage() {
  return (
    <>
      <JsonLd data={howItWorksSchema} />
      <JsonLd data={breadcrumbSchema} />
      <HowItWorksContent />
    </>
  );
}
