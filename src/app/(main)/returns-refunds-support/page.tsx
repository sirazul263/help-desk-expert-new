import type { Metadata } from "next";
import Link from "next/link";
import CopyText from "@/components/CopyText";
import JsonLd from "@/components/JsonLd";
import PageHero from "@/components/PageHero";
import SectionHeader from "@/components/SectionHeader";
import CtaBand from "@/components/CtaBand";

const BASE_URL = "https://www.helpdeskxpert.com";
const PATH = "/returns-refunds-support";
const DESCRIPTION =
  "Returns and refunds support for online stores. We answer return, exchange and refund emails by your policy, from $799 a month.";

export const metadata: Metadata = {
  title: "Ecommerce Returns & Refunds Support",
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: {
    images: [{ url: "/img/share-card.png", width: 1200, height: 630 }],
    title: "Ecommerce Returns & Refunds Support | HelpDeskXpert",
    description: DESCRIPTION,
    url: PATH,
  },
};

const questions = [
  {
    asks: "How do I send this back?",
    we: "Look up the order, check it against your return window, and send the address or label with clear steps.",
    you: "How long customers have, and who pays the postage",
  },
  {
    asks: "Did you get my return?",
    we: "Check the tracking and ask your warehouse if needed, then tell the customer where the parcel is and what comes next.",
    you: "How long your team needs to check a return",
  },
  {
    asks: "Where is my refund?",
    we: "Check whether it has been issued. If it has, we explain how long banks can take. If it hasn't, we send it to you with the order details.",
    you: "Approving the refund, unless you set a limit for us",
  },
  {
    asks: "Can I swap it for another size?",
    we: "Check that the size is in stock, explain how the exchange works, and follow it until the new parcel is on its way.",
    you: "Whether you offer exchanges, store credit or both",
  },
  {
    asks: "You sent me the wrong item.",
    we: "Say sorry, ask for a photo, and arrange the option you have chosen, so the customer doesn't have to explain it twice.",
    you: "Whether they keep it, return it or get a refund",
  },
  {
    asks: "I missed the return date.",
    we: "Explain your policy kindly. If there is a good reason, we pass it to you before saying no.",
    you: "When to make an exception",
  },
];

const steps = [
  {
    title: "1. The first reply",
    desc: "We check the order and your policy, then tell the customer if it can come back and how.",
  },
  {
    title: "2. While it travels",
    desc: "We watch the tracking. If the parcel stops moving, we contact the courier before the customer asks.",
  },
  {
    title: "3. When it arrives",
    desc: "We tell the customer it is with you, and when to expect the refund or exchange.",
  },
  {
    title: "4. The refund",
    desc: "You approve it, or we issue it within the limit you set. Then we confirm the amount and the date.",
  },
  {
    title: "5. If it is late",
    desc: "We write first and give the reason. Silence is what makes people leave a bad review or open a dispute.",
  },
  {
    title: "6. What we learn",
    desc: "We tell you which products come back most and why, so you can fix the size guide or the photos.",
  },
];

const reply = `Hi Emma,

Your return reached our warehouse on Tuesday, thank you. The team is checking it now, and your refund of $64 will be sent by Friday.

It goes back to the card you paid with. After that, your bank may need a few working days to show it.

I'll write again as soon as it has been sent, so you don't need to follow up.

Best wishes,
Customer Support`;

const goodFit = [
  "Customers write two or three times about the same refund",
  "Returns pile up after a sale or after Christmas",
  "Reviews mention slow refunds or no reply",
  "Your team packs orders and answers returns at the same time",
];

const notYet = [
  "You get only a few returns a month",
  "Your return policy isn't written down yet",
  "You need a warehouse to receive and check the parcels. We answer the customers, but we don't handle the goods",
];

const faqs = [
  {
    q: "Do you issue the refunds yourselves?",
    a: "Only if you want us to. You can set an amount we may refund up to and approve anything above it. Or you approve every refund, and we prepare each one with the order details.",
  },
  {
    q: "Which tools do you work in?",
    a: "Your inbox or helpdesk, such as Gorgias, Zendesk, Freshdesk or Gmail, and your store's order page. If you use a returns app, we learn it before we start.",
  },
  {
    q: "What if a customer is angry about a late refund?",
    a: "We check the facts first, say what went wrong, and give a date we can keep. If the refund is stuck on your side, we tell you the same day.",
  },
  {
    q: "Can you help if a refund turns into a PayPal or Klarna dispute?",
    a: "Yes. We gather the order, tracking and messages, and write the reply. You approve it before it goes in.",
  },
  {
    q: "What does it cost?",
    a: "Returns and refund follow-up is part of every plan. Starter is $799 a month for one agent, 40 hours a week. There is no setup fee, and plans are month to month.",
  },
];

const serviceSchema = {
  "@context": "https://schema.org",
  "@type": "Service",
  name: "Ecommerce returns and refunds support",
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
      name: "Returns & Refunds Support",
      item: `${BASE_URL}${PATH}`,
    },
  ],
};

export default function ReturnsRefundsSupportPage() {
  return (
    <>
      <JsonLd data={serviceSchema} />
      <JsonLd data={breadcrumbSchema} />

      <PageHero
        label="Returns & Refunds"
        title="Ecommerce returns and"
        titleHighlight="refunds support"
        description="We answer the return, exchange and refund emails, and keep each customer posted until it is settled. You set the rules and approve the money."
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
          title="What customers ask about returns"
          subtitle="We check the order and your policy before we reply. Anything outside your rules comes to you."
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
          On Shopify? See{" "}
          <Link
            href="/shopify-customer-support"
            className="!text-brand !underline"
          >
            how we support Shopify stores
          </Link>
          . Already have a claim open? See{" "}
          <Link href="/payment-dispute-help" className="!text-brand !underline">
            payment dispute help
          </Link>
          .
        </p>
      </section>

      <section className="section section-alt">
        <SectionHeader
          label="From Start to Finish"
          title="How we follow a return"
          subtitle="The customer hears from us at each step, so there is less reason to ask again."
        />
        <div className="ask-list">
          {steps.map((item) => (
            <div key={item.title} className="ask-card">
              <h3>{item.title}</h3>
              <p>{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <SectionHeader
          label="Example"
          title="A refund update that ends the questions"
          subtitle="It says where the money is, gives a date, and promises the next message. The name and order are made up. You are welcome to copy it."
        />
        <div className="max-w-[760px] !mt-10">
          <CopyText label="Refund update" text={reply} />
        </div>
      </section>

      <section className="section section-alt">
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

      <section className="section">
        <SectionHeader
          label="Questions"
          title="Before you hand over your returns"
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
        title="Are refund emails piling up?"
        description="Book a free 30-minute call. Tell us how returns work in your store, and we'll suggest what to hand over first."
        primaryLabel="Book a Free Consultation →"
        primaryHref="/contact"
        secondaryLabel="See Pricing"
        secondaryHref="/pricing"
      />
    </>
  );
}
