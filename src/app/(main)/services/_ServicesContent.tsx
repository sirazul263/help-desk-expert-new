"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import {
  MessageSquare,
  Mail,
  PhoneCall,
  ShieldCheck,
  Clock,
  Users,
  Activity,
} from "lucide-react";
import PageHero from "@/components/PageHero";
import SectionHeader from "@/components/SectionHeader";
import CtaBand from "@/components/CtaBand";

const coreServices = [
  {
    icon: MessageSquare,
    id: "live-chat",
    title: "Live Chat Support",
    desc: "We answer shoppers in your store's chat, using your policies and your tone of voice.",
    features: [
      "Product, sizing and shipping questions",
      "Order status updates",
      "Handover to your team when needed",
    ],
  },
  {
    icon: Mail,
    id: "email",
    title: "Email & Ticket Management",
    desc: "We read, sort and answer customer emails and tickets, and pass on anything that needs your decision.",
    features: [
      "Order and delivery questions",
      "Tagging and sorting",
      "Saved replies in your tone of voice",
    ],
  },
  {
    icon: ShieldCheck,
    id: "disputes",
    title: "Disputes & Chargebacks",
    desc: "We help you respond to payment disputes, with the order details and evidence gathered in one place.",
    features: [
      "PayPal and Klarna disputes",
      "Airwallex and other payment providers",
      "Order, tracking and message evidence",
    ],
  },
  {
    icon: Clock,
    id: "weekends",
    title: "Weekend & Holiday Cover",
    desc: "Your customers still hear back when your own team is off.",
    features: [
      "24/7 coverage on the Enterprise plan",
      "Weekend and holiday replies",
      "Support during busy sales periods",
    ],
  },
  {
    icon: Users,
    id: "returns",
    title: "Returns & Refunds",
    desc: "We guide customers through returns and exchanges and follow up until the refund is settled.",
    features: [
      "Return and exchange requests",
      "Refund follow-up",
      "Replies that match your store policy",
    ],
  },
  {
    icon: Activity,
    id: "reporting",
    title: "Reporting",
    desc: "We tell you what customers are asking about and what needs your attention.",
    features: [
      "Regular updates",
      "Common questions and complaints",
      "Suggestions for clearer policies",
    ],
  },
  {
    icon: PhoneCall,
    id: "calls",
    title: "Calling Support",
    desc: "Phone help for customers who would rather talk it through.",
    features: [
      "Inbound and outbound calls",
      "Call back scheduling",
      "Handover to your team when needed",
    ],
  },
];

const tools = [
  "Shopify",
  "Shopify Inbox",
  "Gorgias",
  "Zendesk",
  "Freshdesk",
  "Re:amaze",
  "Richpanel",
  "Tidio",
  "Help Scout",
  "Intercom",
  "Gmail",
  "Outlook",
];

const industries = [
  {
    title: "Fashion & Apparel",
    desc: "Sizing, exchanges and return requests.",
  },
  {
    title: "Beauty & Skincare",
    desc: "Product questions and order updates.",
  },
  {
    title: "Home & Living",
    desc: "Delivery times, damaged items and replacements.",
  },
  {
    title: "Accessories & Jewelry",
    desc: "Gift orders, exchanges and refunds.",
  },
  {
    title: "Shoes & Sportswear",
    desc: "Fit questions, returns and stock requests.",
  },
  {
    title: "Gifts & Novelty",
    desc: "Seasonal rushes and delivery deadlines.",
  },
];

const compareRows = [
  {
    feature: "Support agents",
    starter: "1 agent",
    growth: "Up to 3",
    enterprise: "To suit your store",
  },
  {
    feature: "Email and live chat",
    starter: true,
    growth: true,
    enterprise: true,
  },
  {
    feature: "Order and shipping questions",
    starter: true,
    growth: true,
    enterprise: true,
  },
  {
    feature: "Returns and refund follow-up",
    starter: true,
    growth: true,
    enterprise: true,
  },
  {
    feature: "PayPal and Klarna dispute help",
    starter: true,
    growth: true,
    enterprise: true,
  },
  {
    feature: "Regular updates",
    starter: true,
    growth: true,
    enterprise: true,
  },
  {
    feature: "24/7 coverage",
    starter: false,
    growth: false,
    enterprise: true,
  },
  {
    feature: "Weekend and holiday cover",
    starter: "Within your 40 hours",
    growth: true,
    enterprise: true,
  },
  {
    feature: "Phone support",
    starter: false,
    growth: true,
    enterprise: true,
  },
  {
    feature: "Monthly review call",
    starter: false,
    growth: true,
    enterprise: true,
  },
  {
    feature: "Extra cover in busy seasons",
    starter: "Add-on",
    growth: "Add-on",
    enterprise: true,
  },
  {
    feature: "Written service agreement",
    starter: false,
    growth: false,
    enterprise: true,
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.08, duration: 0.5 },
  }),
};

export default function ServicesContent() {
  return (
    <>
      <PageHero
        label="Our Services"
        title="Outsourced customer support"
        titleHighlight="for online stores"
        description="From order questions to refunds and payment disputes, we look after your customers."
      />

      <section className="section">
        <SectionHeader
          label="Core Offerings"
          title="What we do for you"
          subtitle="Support services for Shopify and other online stores."
        />
        <div className="services-hero-grid">
          {coreServices.map((svc, i) => (
            <motion.div
              key={svc.title}
              id={svc.id}
              custom={i}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeUp}
              className="service-big scroll-mt-32"
            >
              <div className="card-icon">
                <svc.icon
                  className="w-[22px] h-[22px] text-brand"
                  strokeWidth={1.8}
                />
              </div>
              <h3 className="text-[1.2rem] font-bold mb-[0.6rem]">
                {svc.title}
              </h3>
              <p className="text-[0.9rem] text-muted leading-[1.75] mb-5">
                {svc.desc}
              </p>
              <ul className="list-none">
                {svc.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </motion.div>
          ))}
          <Link href="/contact" className="service-cta">
            <h3>Not sure where to start?</h3>
            <p>Tell us what your customers ask most. We&apos;ll suggest what to hand over first.</p>
            <span>Book a free call →</span>
          </Link>
        </div>
        <p className="!mt-8 text-center text-[0.95rem] text-muted">
          On Shopify? See{" "}
          <Link
            href="/shopify-customer-support"
            className="!text-brand !underline"
          >
            how we support Shopify stores
          </Link>
          . Facing a chargeback? See{" "}
          <Link href="/payment-dispute-help" className="!text-brand !underline">
            how we help with disputes
          </Link>
          . Refund emails piling up? See{" "}
          <Link
            href="/returns-refunds-support"
            className="!text-brand !underline"
          >
            how we handle returns
          </Link>
          .
        </p>
      </section>

      <section className="section section-alt">
        <SectionHeader
          label="Your Tools"
          title="We work in the tools you already use"
          subtitle="Stores often use one of these. If yours is new to us, we learn it before we start."
        />
        <div className="tools-grid">
          {tools.map((tool) => (
            <div key={tool} className="tool-chip">
              {tool}
            </div>
          ))}
        </div>
      </section>

      <section className="section section-alt">
        <SectionHeader
          label="Stores We Can Help"
          title="Support that fits your store"
          subtitle="We learn your products and policies before we answer your customers."
        />
        <div className="industries-grid">
          {industries.map((ind) => (
            <div key={ind.title} className="industry-card">
              <h3>{ind.title}</h3>
              <p>{ind.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section sec">
        <SectionHeader
          label="Feature Comparison"
          title="What's included in each plan"
          subtitle="Every plan covers emails, returns, refunds and disputes. Bigger plans add more people, phone support and more hours."
        />
        <div className="overflow-x-auto mt-10">
          <table className="compare-table">
            <thead>
              <tr>
                <th>Feature</th>
                <th>
                  <span className="plan-badge plan-starter">Starter</span>
                </th>
                <th>
                  <span className="plan-badge plan-growth">Growth</span>
                </th>
                <th>
                  <span className="plan-badge plan-ent">Enterprise</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {compareRows.map((row, i) => (
                <tr key={i}>
                  <td className="py-[0.85rem] px-4 border-b border-border font-semibold">
                    {row.feature}
                  </td>
                  {[row.starter, row.growth, row.enterprise].map((val, j) => (
                    <td key={j}>
                      {typeof val === "string" ? (
                        val
                      ) : val ? (
                        <span className="yes">✓</span>
                      ) : (
                        <span>—</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="text-center !mt-10">
          <Link href="/pricing" className="btn-lg btn-primary-lg">
            See Full Pricing →
          </Link>
        </div>
      </section>

      <CtaBand
        title="Not sure which service you need?"
        description="Book a free 30-minute call and we'll recommend the right setup for your store."
        primaryLabel="Book a Free Consultation →"
        primaryHref="/contact"
      />
    </>
  );
}
