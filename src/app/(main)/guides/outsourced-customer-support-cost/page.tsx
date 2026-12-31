import type { Metadata } from "next";
import Link from "next/link";
import CtaBand from "@/components/CtaBand";
import JsonLd from "@/components/JsonLd";
import { guideDate, GUIDES } from "@/lib/guides";

const BASE_URL = "https://www.helpdeskxpert.com";
const guide = GUIDES.find(
  (g) => g.slug === "outsourced-customer-support-cost",
)!;
const PATH = `/guides/${guide.slug}`;

export const metadata: Metadata = {
  title: guide.title,
  description: guide.description,
  alternates: { canonical: PATH },
  openGraph: {
    type: "article",
    images: [{ url: "/img/share-card.png", width: 1200, height: 630 }],
    title: guide.title,
    description: guide.description,
    url: PATH,
    publishedTime: guide.published,
    modifiedTime: guide.updated,
  },
};

const HELPWARE =
  "https://helpware.com/blog/ecommerce-support-outsourcing-company";
const CLUTCH = "https://clutch.co/call-centers/customer-support/pricing";
const INFLUX = "https://influx.com/pricing";
const WAGES =
  "https://www.bls.gov/ooh/office-and-administrative-support/customer-service-representatives.htm";
const BENEFITS = "https://www.bls.gov/news.release/archives/ecec_12162026.htm";

const contents = [
  ["ways", "Three ways to pay"],
  ["month", "What it comes to per month"],
  ["hire", "What hiring costs instead"],
  ["extras", "Extra fees to ask about"],
  ["choose", "Which one fits your store"],
  ["wait", "When not to outsource"],
  ["ask", "Questions to ask first"],
  ["our-price", "What we charge"],
  ["questions", "Common questions"],
];

const ways = [
  [
    "Per hour",
    "$7 to $16 offshore, $29 to $42 in the US",
    "The hours an agent works, busy or quiet",
  ],
  ["Per agent", "$1,500 to $4,000 a month", "One person who learns your store"],
  ["Per ticket", "$1 to $7 each", "Only the questions that get answered"],
];

const months = [
  ["Offshore (Asia-Pacific)", "$7 to $16", "$1,210 to $2,770"],
  ["Nearshore (Latin America)", "$12 to $19", "$2,080 to $3,290"],
  ["United States", "$29 to $42", "$5,030 to $7,280"],
];

const tickets = [
  ["200", "$200", "$1,400"],
  ["500", "$500", "$3,500"],
  ["1,000", "$1,000", "$7,000"],
];

const extras = [
  ["Setup and onboarding", "$500 to $5,000, once"],
  ["Evenings and weekends", "1.3 to 1.5 times the day rate"],
  ["Another language", "30% to 60% more"],
  ["Black Friday and other peaks", "10% to 25% more"],
  ["Quality checks and management", "5% to 10% more"],
];

const faqs = [
  {
    q: "What is the cheapest way to outsource support?",
    a: "With few tickets, paying per ticket is usually cheapest, because you don't pay for quiet hours. Once one person is busy most of the day, a monthly agent normally costs less per reply.",
  },
  {
    q: "Is it cheaper than hiring someone?",
    a: "Often, if the team works offshore. A US-based outsourced team can cost as much as your own employee, or more. What you save there is the hiring, training and holiday cover.",
  },
  {
    q: "Does the price include help desk software?",
    a: "Usually not. Tools such as Gorgias or Zendesk are normally billed to you separately. Ask before you compare two quotes.",
  },
  {
    q: "How many tickets can one agent answer?",
    a: "It depends on the questions. An order status reply takes a minute or two, and a dispute can take an hour. Ask for a trial month with your real tickets before you decide on the team size.",
  },
];

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: guide.title,
  description: guide.description,
  datePublished: guide.published,
  dateModified: guide.updated,
  image: `${BASE_URL}/img/share-card.png`,
  mainEntityOfPage: `${BASE_URL}${PATH}`,
  author: { "@type": "Organization", name: "HelpDeskXpert", url: BASE_URL },
  publisher: {
    "@type": "Organization",
    name: "HelpDeskXpert",
    url: BASE_URL,
    logo: { "@type": "ImageObject", url: `${BASE_URL}/img/icon-512.png` },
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
    {
      "@type": "ListItem",
      position: 3,
      name: guide.title,
      item: `${BASE_URL}${PATH}`,
    },
  ],
};

function Source({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="guide-table">
      <table>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[0]}>
              {row.map((cell) => (
                <td key={cell}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function SupportCostGuide() {
  return (
    <>
      <JsonLd data={articleSchema} />
      <JsonLd data={breadcrumbSchema} />

      <article className="guide">
        <header>
          <p className="guide-crumb">
            <Link href="/">Home</Link> / <Link href="/guides">Guides</Link>
          </p>
          <h1>
            How much does outsourced customer support{" "}
            <em className="not-italic text-brand">cost?</em>
          </h1>
          <p className="guide-meta">
            By HelpDeskXpert · Updated {guideDate(guide.updated)} ·{" "}
            {guide.minutes} min read
          </p>
        </header>

        <div className="guide-answer">
          <h2>The short answer</h2>
          <p>
            For an online store, expect <b>$1,500 to $4,000 a month</b> for one
            dedicated agent, or <b>$1 to $7 per ticket</b>. By the hour it is
            about $7 to $16 offshore and $29 to $42 in the US. Some companies
            charge less, including us.
          </p>
        </div>

        <aside className="guide-contents" aria-label="On this page">
          <p>On this page</p>
          <ul>
            {contents.map(([id, name]) => (
              <li key={id}>
                <a href={`#${id}`}>{name}</a>
              </li>
            ))}
          </ul>
        </aside>

        <section id="ways">
          <h2>Three ways to pay</h2>
          <p>
            Most outsourced help desk pricing is one of these three. The ranges
            are <Source href={HELPWARE}>published by Helpware</Source>, a
            support company, for online stores in 2026.
          </p>
          <Table
            head={["You pay", "Usual price", "What you are buying"]}
            rows={ways}
          />
          <p>
            Other lists differ. Clutch, a review site, puts the average at{" "}
            <Source href={CLUTCH}>$25 to $49 an hour</Source>. Influx publishes
            agents <Source href={INFLUX}>from $1,400 a month</Source>. Use these
            as a rough guide, not as a quote.
          </p>
        </section>

        <section id="month">
          <h2>What it comes to per month</h2>
          <p>
            An hourly rate looks small until you multiply it. This is one person
            working 40 hours a week, or about 173 hours a month.
          </p>
          <Table
            head={["Where the agent works", "Per hour", "Per month"]}
            rows={months}
          />
          <p>And this is the same idea when you pay per ticket:</p>
          <Table
            head={["Tickets a month", "At $1 each", "At $7 each"]}
            rows={tickets}
          />
          <p>
            Count your tickets before you ask for a quote. Take the last three
            months from your inbox, and include chat and social messages.
          </p>
        </section>

        <section id="hire">
          <h2>What hiring costs instead</h2>
          <p>
            In the US, customer service staff earn a median of{" "}
            <Source href={WAGES}>$21.53 an hour, or $17.96 in retail</Source>.
            Full time, that is about $3,110 to $3,730 a month in wages.
          </p>
          <p>
            Wages are not the whole cost. Across US private companies, they are{" "}
            <Source href={BENEFITS}>70% of what a worker costs</Source>. The
            rest is paid leave, insurance and payroll taxes. If that holds for
            your store, one person costs about <b>$4,450 to $5,330 a month</b>,
            before hiring, training and software.
          </p>
          <p className="guide-note">
            One employee also covers one shift. You still need someone for
            weekends, holidays and sick days.
          </p>
        </section>

        <section id="extras">
          <h2>Extra fees to ask about</h2>
          <p>
            Two quotes with the same monthly price can end up far apart. These
            are the extras <Source href={HELPWARE}>Helpware lists</Source>:
          </p>
          <Table head={["Extra", "What it can add"]} rows={extras} />
          <p>
            Not everyone charges them. Influx says it has{" "}
            <Source href={INFLUX}>no setup fee</Source>, and neither do we. Ask
            for each one in writing.
          </p>
        </section>

        <section id="choose">
          <h2>Which one fits your store</h2>
          <ul>
            <li>
              <b>Per ticket</b> if you have few questions, or they come in
              bursts.
            </li>
            <li>
              <b>Per hour</b> if you need cover at certain times, such as
              evenings or a launch week.
            </li>
            <li>
              <b>Per agent</b> if questions come in all day and you want the
              same person to know your products.
            </li>
          </ul>
          <p>
            <b>A quick check:</b> divide the monthly price of an agent by your
            tickets. An agent at $1,500 who answers 600 tickets costs $2.50 a
            ticket. If you only get 100, it is $15, and paying per ticket is
            better.
          </p>
        </section>

        <section id="wait">
          <h2>When not to outsource</h2>
          <ul>
            <li>
              You get a few questions a day and can answer them yourself in half
              an hour.
            </li>
            <li>
              Most questions are the same one. Fix the product page or the
              shipping email first.
            </li>
            <li>
              Your return and refund rules aren&apos;t written down. An outside
              team needs them to give the right answers.
            </li>
          </ul>
        </section>

        <section id="ask">
          <h2>Questions to ask first</h2>
          <ul>
            <li>Is the agent only for my store, or shared with others?</li>
            <li>Which hours are included, and in which time zone?</li>
            <li>What counts as one ticket? Is a follow-up reply charged?</li>
            <li>What do I pay in a busy month?</li>
            <li>Who can approve a refund?</li>
            <li>How do I cancel, and how much notice do you need?</li>
          </ul>
        </section>

        <section id="our-price">
          <h2>What we charge</h2>
          <p>
            We sell this service, so here are our own numbers to compare. Our
            Starter plan is <b>$799 a month</b> for one agent, 40 hours a week,
            answering email and live chat. Growth covers up to three agents for{" "}
            <b>$1,899 a month</b>, with phone, weekends and holidays. There is
            no setup fee, and you can cancel with 30 days&apos; notice.
          </p>
          <p>
            See <Link href="/pricing">everything in each plan</Link>.
          </p>
        </section>

        <section id="questions">
          <h2>Common questions</h2>
          {faqs.map((f) => (
            <div key={f.q} className="guide-faq">
              <h3>{f.q}</h3>
              <p>{f.a}</p>
            </div>
          ))}
        </section>

        <div className="guide-end">
          <p>
            Prices checked on {guideDate(guide.updated)}, in US dollars. Monthly
            figures are our own sums from the hourly rates, rounded. Prices
            change, so ask each company for a current quote.
          </p>
          <p>
            Sources: <Source href={HELPWARE}>Helpware</Source>,{" "}
            <Source href={CLUTCH}>Clutch</Source>,{" "}
            <Source href={INFLUX}>Influx</Source>,{" "}
            <Source href={WAGES}>US wages (BLS)</Source>,{" "}
            <Source href={BENEFITS}>US employer costs (BLS)</Source>.
          </p>
        </div>
      </article>

      <CtaBand
        title="Not sure what your store needs?"
        description="Tell us how many questions you get. We'll say which plan fits, or if you don't need one yet."
        primaryLabel="Book a Free Consultation →"
        primaryHref="/contact"
      />
    </>
  );
}
