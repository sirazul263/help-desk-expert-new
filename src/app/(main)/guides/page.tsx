import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import PageHero from "@/components/PageHero";
import { guideDate, GUIDES } from "@/lib/guides";

const BASE_URL = "https://www.helpdeskxpert.com";
const TITLE = "Customer Support Guides for Online Stores";
const DESCRIPTION =
  "Practical guides for online stores: how to answer payment disputes, returns and difficult customer emails, with replies you can copy.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/guides" },
  openGraph: {
    images: [{ url: "/img/share-card.png", width: 1200, height: 630 }],
    title: `${TITLE} | HelpDeskXpert`,
    description: DESCRIPTION,
    url: "/guides",
  },
};

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: BASE_URL },
    {
      "@type": "ListItem",
      position: 2,
      name: "Guides",
      item: `${BASE_URL}/guides`,
    },
  ],
};

export default function GuidesPage() {
  return (
    <>
      <JsonLd data={breadcrumbSchema} />
      <PageHero
        label="Guides"
        title="Customer support guides for"
        titleHighlight="online stores"
        description="How to answer the messages that cost stores money, with replies you can copy."
      />
      <section className="section guide-list">
        {GUIDES.map((g) => (
          <article key={g.slug}>
            <p className="guide-meta">
              {g.topic} · {g.minutes} min read
            </p>
            <h2>
              <Link href={`/guides/${g.slug}`}>{g.title}</Link>
            </h2>
            <p>{g.description}</p>
            <p className="guide-meta">Updated {guideDate(g.updated)}</p>
          </article>
        ))}
      </section>
    </>
  );
}
