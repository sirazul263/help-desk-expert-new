import type { Metadata } from "next";
import VideoToContact from "@/components/VideoToContact";
import JsonLd from "@/components/JsonLd";
import ContactContent from "./_ContactContent";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Book a free 30-minute consultation with HelpDeskXpert. Tell us about your online store and what your customers ask most.",
  alternates: { canonical: "/contact" },
  openGraph: {
    images: [{ url: "/img/share-card.png", width: 1200, height: 630 }],
    title: "Contact HelpDeskXpert",
    description:
      "Book a free 30-minute consultation — no sales pressure, just honest advice about your support needs.",
    url: "/contact",
  },
};

const contactSchema = {
  "@context": "https://schema.org",
  "@type": "ContactPage",
  name: "Contact HelpDeskXpert",
  description: "Book a free consultation about customer support for your online store.",
  url: "https://www.helpdeskxpert.com/contact",
};

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: "https://www.helpdeskxpert.com" },
    { "@type": "ListItem", position: 2, name: "Contact", item: "https://www.helpdeskxpert.com/contact" },
  ],
};

export default function ContactPage() {
  return (
    <>
      <JsonLd data={contactSchema} />
      <JsonLd data={breadcrumbSchema} />
      <VideoToContact />
      <ContactContent />
    </>
  );
}
