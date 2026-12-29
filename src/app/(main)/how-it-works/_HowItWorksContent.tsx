"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import SectionHeader from "@/components/SectionHeader";
import CtaBand from "@/components/CtaBand";

const timelineSteps = [
  {
    num: "01",
    title: "Book a Discovery Call",
    desc: "A 30-minute call with our team to understand your store, your customers, the tools you use now, and what takes up your time. We'll ask about ticket volume, response time expectations, tone of voice, and how you handle returns and refunds.",
    chips: ["30 min call", "No commitment", "Same-day booking"],
  },
  {
    num: "02",
    title: "We Agree on a Plan",
    desc: "We decide together what we handle and what comes to you: which emails we answer, how returns and refunds should go, and when to check with you first. Nothing starts until you are happy with the plan.",
    chips: ["Clear list of tasks", "Your rules for refunds", "You approve before start"],
  },
  {
    num: "03",
    title: "We Learn Your Store",
    desc: "We go through your products, shipping times, return policy and past customer emails. We learn how you like to talk to customers, so our replies sound like your store.",
    chips: ["Products & policies", "Common questions", "Your tone of voice", "Helpdesk access"],
  },
  {
    num: "04",
    title: "Go Live & Stay in Touch",
    desc: "We start answering your customers and send you regular updates on what they are asking. You can change the plan at any time.",
    chips: ["Regular updates", "Common questions flagged", "Change the plan anytime"],
  },
];

const inboxExamples = [
  {
    tag: "Delivery",
    customer: "My order says delivered, but I haven't received it.",
    action:
      "We check the tracking, contact the courier, and tell the customer what happens next.",
  },
  {
    tag: "Return",
    customer: "The size is wrong. Can I exchange it?",
    action:
      "We check your return policy, explain the steps, and follow up until the exchange is done.",
  },
  {
    tag: "PayPal dispute",
    customer: "I've opened a case because my item never arrived.",
    action:
      "We gather the order, tracking and messages, and prepare the reply for you to approve.",
  },
];

const stats = [
  { value: "30 min", desc: "Free call to talk about your store and what you need" },
  { value: "7 days", desc: "Support every day of the week, holidays included" },
  { value: "Monthly", desc: "Month-to-month agreement, no long contract" },
];

const youProvide = [
  "Access to your inbox or helpdesk",
  "Your shipping and return policies",
  "Your saved replies or FAQ, if you have them",
  "About 1 hour to walk us through your store",
  "A quick answer when something needs your decision",
];

const weHandle = [
  "Replies to customer emails and chats",
  "Order and shipping questions",
  "Returns, exchanges and refund follow-up",
  "Help with PayPal, Klarna and other disputes",
  "Weekend and holiday cover",
  "Regular updates on what customers are asking",
];

const faqs = [
  {
    q: "What if I don't have an FAQ or written policies yet?",
    a: "That's fine. We'll go through your past customer emails with you, note the questions that come up most, and agree on how you want each one answered.",
  },
  {
    q: "Do I need to share my password?",
    a: "No. Please don't send us your password. Add us as a staff user with only the access we need. You can remove that access at any time.",
  },
  {
    q: "Do you decide who gets a refund?",
    a: "No, you do. We follow the rules you set, and anything outside those rules comes to you first.",
  },
  {
    q: "What if I'm not happy with a reply?",
    a: "Tell us. We'll put it right with the customer where we can, and change how we answer that question from then on.",
  },
];

export default function HowItWorksContent() {
  return (
    <>
      <PageHero
        label="How It Works"
        title="From first call to live support,"
        titleHighlight="step by step"
        description="A simple start: we talk, agree on a plan, learn your store, and begin answering your customers."
      />

      <section className="section">
        <SectionHeader
          label="The Process"
          title="Four steps to your dream support team"
          subtitle="Each step is designed to be fast and low-effort on your side — we do the heavy lifting."
        />
        <div className="process-layout">
          <div className="timeline">
            {timelineSteps.map((step, i) => (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15, duration: 0.5 }}
                className="t-step"
              >
                <div className="t-num">{step.num}</div>
                <div className="t-body">
                  <h3>{step.title}</h3>
                  <p>{step.desc}</p>
                  <div className="detail-chips">
                    {step.chips.map((chip) => (
                      <span key={chip} className="chip">
                        {chip}
                      </span>
                    ))}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
          <aside className="inbox-examples">
            <div className="inbox-head">
              <h3>A day in your inbox</h3>
              <span className="inbox-badge">Examples</span>
            </div>
            {inboxExamples.map((item) => (
              <div key={item.tag} className="inbox-item">
                <span className="chip">{item.tag}</span>
                <p className="inbox-customer">&ldquo;{item.customer}&rdquo;</p>
                <p className="inbox-action">
                  <strong>What we do:</strong> {item.action}
                </p>
              </div>
            ))}
            <Link href="/contact" className="inbox-cta">
              Book a free call →
            </Link>
          </aside>
        </div>
      </section>

      <section className="section section-alt">
        <SectionHeader
          label="At a Glance"
          title="What you can count on"
        />
        <div className="onboarding-grid">
          {stats.map((stat, i) => (
            <motion.div
              key={stat.value}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
              className="ob-card"
            >
              <div className="big-num">{stat.value}</div>
              <p>{stat.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="section">
        <SectionHeader
          label="What to Expect"
          title="What you do and what we do"
          subtitle="You make the decisions. We take care of the daily work."
        />
        <div className="grid grid-cols-1 md:grid-cols-2 !gap-6 !mt-10">
          <div className="bg-card border border-border rounded-[14px] !p-8">
            <div className="text-[0.78rem] uppercase tracking-[0.1em] text-muted !mb-4">
              You provide
            </div>
            <ul className="list-none">
              {youProvide.map((item) => (
                <li
                  key={item}
                  className="!py-2 border-b border-border text-[0.9rem] flex items-center gap-3 last:border-b-0"
                >
                  <span className="text-brand2">→</span> {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-[rgba(255,92,53,0.05)] border border-[rgba(255,92,53,0.35)] rounded-[14px] !p-8">
            <div className="text-[0.78rem] uppercase tracking-[0.1em] text-brand !mb-4">
              We handle
            </div>
            <ul className="list-none">
              {weHandle.map((item) => (
                <li
                  key={item}
                  className="!py-2 border-b border-border text-[0.9rem] flex items-center gap-3 last:border-b-0"
                >
                  <span className="text-success">✓</span> {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <SectionHeader
          label="Quick Answers"
          title="Common questions about the process"
        />
        <div className="!mt-10">
          {faqs.map((faq) => (
            <div key={faq.q} className="border-b border-border !py-5">
              <h4 className="!text-[0.975rem] font-semibold !mb-[0.4rem]">
                {faq.q}
              </h4>
              <p className="!text-[0.875rem] !text-muted !leading-[1.7]">
                {faq.a}
              </p>
            </div>
          ))}
        </div>
        <div className="text-center !mt-10">
          <Link href="/faq" className=" btn-lg btn-outline-lg">
            Read All FAQs →
          </Link>
        </div>
      </section>

      <CtaBand
        title="Ready to get started?"
        description="Book your free 30-minute call and tell us about your store."
        primaryLabel="Book a Free Consultation →"
        primaryHref="/contact"
        secondaryLabel="View Pricing"
        secondaryHref="/pricing"
      />
    </>
  );
}
