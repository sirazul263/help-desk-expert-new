import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import PageHero from "@/components/PageHero";
import SectionHeader from "@/components/SectionHeader";
import CtaBand from "@/components/CtaBand";

const BASE_URL = "https://www.helpdeskxpert.com";
const PATH = "/payment-dispute-help";
const TITLE = "PayPal, Klarna & Shopify Dispute Help";
const DESCRIPTION =
  "Help with PayPal disputes, Klarna disputes and Shopify chargebacks. We gather the order, tracking and messages, write the reply, and you approve it.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: {
    images: [{ url: "/img/share-card.png", width: 1200, height: 630 }],
    title: `${TITLE} | HelpDeskXpert`,
    description: DESCRIPTION,
    url: PATH,
  },
};

const deadlines = [
  {
    title: "PayPal disputes",
    time: "10 days to respond",
    desc: "If you don't reply in time and the buyer turns the dispute into a claim, PayPal decides for the buyer.",
    source: "PayPal help",
    href: "https://www.paypal.com/us/cshelp/article/HELP1083",
  },
  {
    title: "Klarna disputes",
    time: "Deadline shown on each case",
    desc: "Miss it and the case is settled for the customer. For a missing parcel, a tracking link alone isn't enough: Klarna asks for proof of delivery as an attachment.",
    source: "Klarna guide",
    href: "https://docs.klarna.com/acquirer/klarna/after-payments/disputes/disputes-management-v4/disputes-evidence/",
  },
  {
    title: "Shopify chargebacks",
    time: "Due 7 to 21 days after filing",
    desc: "If nothing is added by the due date, the chargeback is accepted automatically. Once you submit your reply, you can't edit it.",
    source: "Shopify help",
    href: "https://help.shopify.com/en/manual/payments/chargebacks/chargebacks-in-admin",
  },
];

const reasons = [
  {
    says: "It never arrived.",
    gather:
      "Tracking history, proof of delivery, the address on the order, and any messages about the delivery.",
  },
  {
    says: "It isn't what I ordered.",
    gather:
      "The product page, the order details, the customer's photos, and what you offered to put it right.",
  },
  {
    says: "I returned it and got no refund.",
    gather:
      "Your return policy, whether the parcel came back, and proof of any refund already sent.",
  },
  {
    says: "I didn't make this purchase.",
    gather:
      "Order and delivery details, past orders from the same customer, and any messages they sent you.",
  },
  {
    says: "I was charged the wrong amount.",
    gather:
      "The invoice, discounts, shipping and tax, and a short explanation of how the total was reached.",
  },
  {
    says: "I cancelled this order.",
    gather:
      "When they asked to cancel, when the order shipped, and what your cancellation policy says.",
  },
];

const steps = [
  {
    title: "We note the deadline",
    desc: "We check the reason, the amount and the last day to reply, so nothing is left to the final hour.",
  },
  {
    title: "We gather the evidence",
    desc: "Order, tracking, messages and policy go in one place. If something is missing, we tell you.",
  },
  {
    title: "We suggest fight or refund",
    desc: "If the customer is right, a refund can be the better choice. We say so, and you decide.",
  },
  {
    title: "You approve the reply",
    desc: "We write a short, clear answer to the customer's exact reason. It goes in only after you say yes.",
  },
];

const wont = [
  "Promise that you will win. PayPal, Klarna or the customer's bank makes the decision.",
  "Change or make up evidence. We only use what really happened.",
  "Give legal advice. For a legal claim, speak to a lawyer.",
];

const helpNext = [
  "Answer delivery questions before they turn into disputes",
  "Tell you when the same complaint keeps coming back",
  "Suggest clearer wording for your return and shipping pages",
];

const faqs = [
  {
    q: "Is dispute help included in your plans?",
    a: "Yes. Every plan includes help with PayPal and Klarna disputes, along with customer emails, returns and refunds.",
  },
  {
    q: "Do you need my PayPal or Klarna password?",
    a: "No. Please don't send us a password. You can add us as a user with limited access where the service allows it, or send us the case details and submit the reply yourself.",
  },
  {
    q: "I have a dispute due in a few days. Can you help?",
    a: "Message us on WhatsApp with the reason and the deadline. Leave out card numbers and passwords. We'll tell you honestly whether there is enough time.",
  },
  {
    q: "Should I refund the customer or fight the dispute?",
    a: "It depends on the evidence and the amount. If the parcel is lost or the item was wrong, a refund is often the fair answer. If you have proof of delivery and clear messages, it can be worth replying.",
  },
  {
    q: "Which payment services have you handled?",
    a: "PayPal, Klarna, Airwallex and other chargebacks. If yours is new to us, we read its rules before we reply.",
  },
];

const serviceSchema = {
  "@context": "https://schema.org",
  "@type": "Service",
  name: "Payment dispute and chargeback help for online stores",
  serviceType: "Payment dispute support",
  description: DESCRIPTION,
  url: `${BASE_URL}${PATH}`,
  provider: { "@type": "Organization", name: "HelpDeskXpert", url: BASE_URL },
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
      name: "Payment Dispute Help",
      item: `${BASE_URL}${PATH}`,
    },
  ],
};

export default function PaymentDisputeHelpPage() {
  return (
    <>
      <JsonLd data={serviceSchema} />
      <JsonLd data={breadcrumbSchema} />

      <PageHero
        label="Disputes & Chargebacks"
        title="PayPal and Klarna disputes,"
        titleHighlight="answered with evidence"
        description="We gather the order, tracking and messages, write the reply, and send it to you to approve. Shopify chargebacks too."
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
          label="Deadlines"
          title="Check how long you have first"
          subtitle="A missed deadline usually means a lost case. Your own case page always has the final date."
        />
        <div className="ask-list">
          {deadlines.map((item) => (
            <article key={item.title} className="ask-card">
              <h3>{item.title}</h3>
              <p className="!text-brand !font-semibold !mb-2">{item.time}</p>
              <p>{item.desc}</p>
              <p className="ask-you">
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="!text-brand !underline"
                >
                  {item.source}
                </a>
              </p>
            </article>
          ))}
        </div>
        <p className="!mt-6 text-[0.88rem] text-muted">
          Checked on 29 December 2026. These rules can change and may differ by
          country.
        </p>
      </section>

      <section className="section section-alt">
        <SectionHeader
          label="Evidence"
          title="What we gather for each reason"
          subtitle="Proof of delivery won't settle a complaint about the wrong item. The reply has to answer what the customer said."
        />
        <div className="ask-list">
          {reasons.map((item) => (
            <article key={item.says} className="ask-card">
              <h3>&ldquo;{item.says}&rdquo;</h3>
              <p>{item.gather}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section">
        <SectionHeader
          label="How It Works"
          title="From new dispute to finished reply"
        />
        <ol className="dispute-steps">
          {steps.map((step, i) => (
            <li key={step.title}>
              <span aria-hidden="true">{i + 1}</span>
              <div>
                <h3>{step.title}</h3>
                <p>{step.desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="section section-alt">
        <SectionHeader
          label="Being Clear"
          title="What we won't do, and how we help next time"
        />
        <div className="grid grid-cols-1 md:grid-cols-2 !gap-6 !mt-10">
          <div className="fit-card">
            <h3>We won&apos;t</h3>
            <ul>
              {wont.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="fit-card fit-good">
            <h3>To help prevent the next one, we</h3>
            <ul>
              {helpNext.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="section">
        <SectionHeader label="Questions" title="Common questions about disputes" />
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
          Writing the reply yourself? Read our guide:{" "}
          <Link
            href="/guides/paypal-item-not-received-dispute"
            className="!text-brand !underline"
          >
            what to reply to a PayPal item not received dispute
          </Link>
          .
        </p>
        <p className="!mt-3 text-[0.95rem] text-muted">
          Need help with everyday emails too? See{" "}
          <Link
            href="/shopify-customer-support"
            className="!text-brand !underline"
          >
            Shopify customer support
          </Link>
          .
        </p>
      </section>

      <CtaBand
        title="Tell us about your disputes"
        description="Book a free 30-minute call. We'll look at what keeps causing them and how we can help."
        primaryLabel="Book a Free Consultation →"
        primaryHref="/contact"
        secondaryLabel="See Pricing"
        secondaryHref="/pricing"
      />
    </>
  );
}
