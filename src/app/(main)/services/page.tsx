import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import ServicesContent from "./_ServicesContent";

export const metadata: Metadata = {
  title: "Customer Support Services",
  description:
    "Explore HelpDeskXpert's full suite of outsourced support services: live chat, customer emails, returns and refunds, payment disputes, and weekend and holiday cover.",
  alternates: { canonical: "/services" },
  openGraph: {
    images: [{ url: "/img/og-default.png", width: 1200, height: 630 }],
    title: "Customer Support Services | HelpDeskXpert",
    description:
      "Live chat, customer emails, returns, refunds and payment disputes — for your online store.",
    url: "/services",
  },
};

const servicesSchema = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "HelpDeskXpert Support Services",
  description: "Outsourced customer support services for online stores",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "Live Chat Support",
      description:
        "Answers for shoppers while they are on your store.",
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "Email & Ticket Management",
      description:
        "Replies to customer emails about orders, shipping and more.",
    },
    {
      "@type": "ListItem",
      position: 3,
      name: "Disputes & Chargebacks",
      description:
        "Help responding to PayPal, Klarna, Airwallex and other payment disputes.",
    },
    {
      "@type": "ListItem",
      position: 4,
      name: "Weekend & Holiday Cover",
      description:
        "Customers still hear back when your own team is off.",
    },
    {
      "@type": "ListItem",
      position: 5,
      name: "Returns & Refunds",
      description:
        "Help with returns, exchanges and refund follow-up.",
    },
    {
      "@type": "ListItem",
      position: 6,
      name: "Reporting",
      description:
        "Regular updates on what customers are asking.",
    },
  ],
};

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: "https://www.helpdeskxpert.com" },
    { "@type": "ListItem", position: 2, name: "Services", item: "https://www.helpdeskxpert.com/services" },
  ],
};

export default function ServicesPage() {
  return (
    <>
      <JsonLd data={servicesSchema} />
      <JsonLd data={breadcrumbSchema} />
      <ServicesContent />
    </>
  );
}
