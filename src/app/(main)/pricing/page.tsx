import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import PricingContent from "./_PricingContent";

export const metadata: Metadata = {
  title: "Outsourced Help Desk Pricing from $799/mo",
  description:
    "Outsourced help desk pricing for online stores. Starter $799/mo, Growth $1,899/mo, or a custom plan. No setup fee, cancel with 30 days' notice.",
  alternates: { canonical: "/pricing" },
  openGraph: {
    images: [{ url: "/img/share-card.png", width: 1200, height: 630 }],
    title: "Outsourced Help Desk Pricing from $799/mo | HelpDeskXpert",
    description:
      "Month-to-month customer support plans for online stores, from $799/mo. No setup fees.",
    url: "/pricing",
  },
};

const pricingSchema = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "HelpDeskXpert Pricing Plans",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      item: {
        "@type": "Offer",
        name: "Starter Plan",
        description: "1 support agent for email and live chat, 40 hours a week",
        price: "799",
        priceCurrency: "USD",
        priceSpecification: {
          "@type": "UnitPriceSpecification",
          price: "799",
          priceCurrency: "USD",
          unitCode: "MON",
        },
      },
    },
    {
      "@type": "ListItem",
      position: 2,
      item: {
        "@type": "Offer",
        name: "Growth Plan",
        description: "Up to 3 support agents with phone support and full weekend and holiday cover",
        price: "1899",
        priceCurrency: "USD",
        priceSpecification: {
          "@type": "UnitPriceSpecification",
          price: "1899",
          priceCurrency: "USD",
          unitCode: "MON",
        },
      },
    },
    {
      "@type": "ListItem",
      position: 3,
      item: {
        "@type": "Offer",
        name: "Enterprise Plan",
        description: "A team and plan to suit your store, with 24/7 coverage and custom pricing",
      },
    },
  ],
};

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: "https://www.helpdeskxpert.com" },
    { "@type": "ListItem", position: 2, name: "Pricing", item: "https://www.helpdeskxpert.com/pricing" },
  ],
};

export default function PricingPage() {
  return (
    <>
      <JsonLd data={pricingSchema} />
      <JsonLd data={breadcrumbSchema} />
      <PricingContent />
    </>
  );
}
