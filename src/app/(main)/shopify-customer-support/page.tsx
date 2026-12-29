import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import PageHero from "@/components/PageHero";
import SectionHeader from "@/components/SectionHeader";
import CtaBand from "@/components/CtaBand";

const BASE_URL = "https://www.helpdeskxpert.com";
const PATH = "/shopify-customer-support";
const DESCRIPTION =
  "Outsourced customer support for Shopify stores. We answer order, delivery, return and refund questions using your policies, from $799 a month with no setup fee.";

export const metadata: Metadata = {
  title: "Shopify Customer Support Outsourcing",
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: {
    images: [{ url: "/img/share-card.png", width: 1200, height: 630 }],
    title: "Shopify Customer Support Outsourcing | HelpDeskXpert",
    description: DESCRIPTION,
    url: PATH,
  },
};

const questions = [
  {
    asks: "Where is my order?",
    we: "Open the order, check the tracking, contact the courier if it has stopped moving, and tell the customer what happens next.",
    you: "Whether to resend or refund a lost parcel",
  },
  {
    asks: "Can I change my address or size?",
    we: "Check whether the order has shipped. If it hasn't, we update it or pass it to whoever packs your orders.",
    you: "How late a change is still allowed",
  },
  {
    asks: "How do I return this?",
    we: "Check the order date against your return policy, send the steps, and follow up until the return arrives.",
    you: "What to do with returns outside your policy",
  },
  {
    asks: "When will I get my refund?",
    we: "Check whether the refund has been issued and explain when to expect it. If it hasn't, we send it to you with the details.",
    you: "Approving the refund, unless you set a limit for us",
  },
  {
    asks: "My item arrived damaged.",
    we: "Ask for photos, note the order, and offer the option you have chosen for damaged items.",
    you: "Replacement, refund or store credit",
  },
  {
    asks: "Which size should I buy?",
    we: "Answer from your size guide and product pages, and tell you when a page leaves people guessing.",
    you: "Any change to the product page",
  },
];

const access = [
  {
    title: "Orders and customers",
    desc: "So we can look up an order, read its history and see where it was sent.",
  },
  {
    title: "Products",
    desc: "View only, so our answers match what is on your store.",
  },
  {
    title: "Returns",
    desc: "Only if you want us to create returns in Shopify. Otherwise we send you the details.",
  },
  {
    title: "Refunds",
    desc: "Your choice. Shopify lists this as its own permission, so you can leave it off and approve every refund yourself.",
  },
  {
    title: "Your inbox or helpdesk",
    desc: "Shopify Inbox, Gorgias, Zendesk, Gmail or the tool you use now. Refund settings there are separate, so we check those with you too.",
  },
  {
    title: "What we don't need",
    desc: "Your password, your bank details, or access to your theme and store settings.",
  },
];

const goodFit = [
  "Customer emails take up time you need for products or marketing",
  "Replies slow down on weekends, holidays or during a sale",
  "The same order and return questions come in every day",
  "You want a person to answer, but don't want to hire yet",
];

const notYet = [
  "You get only a few emails a week and can answer them yourself",
  "You need someone to fix your theme or build your store",
  "Your return and shipping rules change from day to day",
];

const faqs = [
  {
    q: "How much does it cost to outsource Shopify customer support?",
    a: "Our Starter plan is $799 a month for one agent, 40 hours a week. Growth is $1,899 a month for up to three agents, with phone support and full weekend and holiday cover. There is no setup fee, and plans are month to month.",
  },
  {
    q: "Can you work without permission to issue refunds?",
    a: "Yes. In Shopify, refunding an order is a separate permission. If you leave it off, we prepare the refund request with the order details and you approve it.",
  },
  {
    q: "Do you work in Shopify Inbox?",
    a: "Yes. We can also work in Gorgias, Zendesk, Freshdesk, Re:amaze, Richpanel, Tidio, Gmail and others. If your tool is new to us, we learn it before we start.",
  },
  {
    q: "Will customers know they are talking to an outside team?",
    a: "We reply as your store's support team, in your tone of voice and by your rules. If you'd rather tell customers about us, that is fine too.",
  },
  {
    q: "What happens to a question you can't answer?",
    a: "It comes to you with the order details and a short note on what the customer needs. Once you decide, we reply, and we use that answer the next time.",
  },
];

const serviceSchema = {
  "@context": "https://schema.org",
  "@type": "Service",
  name: "Shopify customer support outsourcing",
  serviceType: "Customer support outsourcing",
  description: DESCRIPTION,
  url: `${BASE_URL}${PATH}`,
  provider: {
    "@type": "Organization",
    name: "HelpDeskXpert",
    url: BASE_URL,
  },
  offers: {
    "@type": "Offer",
    price: "799",
    priceCurrency: "USD",
    url: `${BASE_URL}/pricing`,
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
      name: "Services",
      item: `${BASE_URL}/services`,
    },
    {
      "@type": "ListItem",
      position: 3,
      name: "Shopify Customer Support",
      item: `${BASE_URL}${PATH}`,
    },
  ],
};

export default function ShopifyCustomerSupportPage() {
  return (
    <>
      <JsonLd data={serviceSchema} />
      <JsonLd data={breadcrumbSchema} />

      <PageHero
        label="Shopify Customer Support"
        title="Shopify customer support,"
        titleHighlight="handled for you"
        description="We answer your customers' emails and chats about orders, delivery, returns and refunds. You set the rules and keep the final say."
      >
        <div className="flex flex-wrap justify-center gap-4 !mt-8">
          <Link href="/contact" className="btn-lg btn-primary-lg">
            Book a Free Consultation →
          </Link>
          <Link href="/pricing" className="btn-lg btn-outline-lg">
            See Pricing
          </Link>
        </div>
      </PageHero>

      <section className="section">
        <SectionHeader
          label="Everyday Questions"
          title="What Shopify customers ask, and what we do"
          subtitle="We look up the order before we reply, so the customer gets a real answer. Anything outside your rules comes to you."
        />
        <div className="ask-list">
          {questions.map((item) => (
            <article key={item.asks} className="ask-card">
              <h3>&ldquo;{item.asks}&rdquo;</h3>
              <p>{item.we}</p>
              <p className="ask-you">
                <strong>You decide:</strong> {item.you}
              </p>
            </article>
          ))}
        </div>
        <p className="!mt-8 text-[0.95rem] text-muted">
          We also help with{" "}
          <Link href="/payment-dispute-help" className="!text-brand !underline">
            PayPal and Klarna disputes
          </Link>
          ,{" "}
          <Link href="/services" className="!text-brand !underline">
            phone calls and weekend cover
          </Link>
          .
        </p>
      </section>

      <section className="section section-alt">
        <SectionHeader
          label="Access"
          title="The Shopify access we need"
          subtitle="You add us as a user with limited permissions, and you can remove us at any time."
        />
        <div className="ask-list">
          {access.map((item) => (
            <div key={item.title} className="ask-card">
              <h3>{item.title}</h3>
              <p>{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <SectionHeader
          label="Is It Right for You?"
          title="When outsourcing helps, and when it can wait"
        />
        <div className="grid grid-cols-1 md:grid-cols-2 !gap-6 !mt-10">
          <div className="fit-card fit-good">
            <h3>It helps when</h3>
            <ul>
              {goodFit.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="fit-card">
            <h3>It can wait when</h3>
            <ul>
              {notYet.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <SectionHeader
          label="Questions"
          title="Before you hand over your inbox"
        />
        <div className="!mt-10">
          {faqs.map((faq) => (
            <div key={faq.q} className="border-b border-border !py-5">
              <h3 className="!text-[1rem] font-semibold !mb-[0.4rem]">
                {faq.q}
              </h3>
              <p className="!text-[0.92rem] !text-muted !leading-[1.7]">
                {faq.a}
              </p>
            </div>
          ))}
        </div>
        <p className="!mt-8 text-[0.95rem] text-muted">
          See{" "}
          <Link href="/how-it-works" className="!text-brand !underline">
            how we get started
          </Link>{" "}
          or read{" "}
          <Link href="/faq" className="!text-brand !underline">
            all FAQs
          </Link>
          .
        </p>
      </section>

      <CtaBand
        title="Tell us what your customers ask most"
        description="Book a free 30-minute call. We'll suggest what to hand over first."
        primaryLabel="Book a Free Consultation →"
        primaryHref="/contact"
        secondaryLabel="See Pricing"
        secondaryHref="/pricing"
      />
    </>
  );
}
