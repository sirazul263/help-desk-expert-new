import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import AboutContent from "./_AboutContent";

export const metadata: Metadata = {
  title: "About Our Ecommerce Support Company",
  description:
    "HelpDeskXpert provides customer support for Shopify and online stores, with 7 years of experience and clients in the USA, UK, Canada, Australia and Europe.",
  alternates: { canonical: "/about" },
  openGraph: {
    images: [{ url: "/img/share-card.png", width: 1200, height: 630 }],
    title: "About HelpDeskXpert",
    description:
      "Customer support for online stores, based in Bangladesh and working with stores around the world.",
    url: "/about",
  },
};

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "HelpDeskXpert",
  url: "https://www.helpdeskxpert.com",
  description:
    "Customer support for Shopify and online stores. We answer customer emails, handle returns and refunds, and help with PayPal and Klarna disputes, including on weekends and holidays.",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Pachuria",
    addressLocality: "Rajbari",
    postalCode: "7711",
    addressCountry: "BD",
  },
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "sales",
    email: "contact@helpdeskxpert.com",
    availableLanguage: "English",
  },
  sameAs: [
    "https://web.facebook.com/HelpDeskXpert",
    "https://www.linkedin.com/company/help-desk-xpert",
  ],
};

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: "https://www.helpdeskxpert.com" },
    { "@type": "ListItem", position: 2, name: "About", item: "https://www.helpdeskxpert.com/about" },
  ],
};

export default function AboutPage() {
  return (
    <>
      <JsonLd data={organizationSchema} />
      <JsonLd data={breadcrumbSchema} />
      <AboutContent />
    </>
  );
}
