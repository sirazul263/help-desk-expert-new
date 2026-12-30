"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import SectionHeader from "@/components/SectionHeader";
import CtaBand from "@/components/CtaBand";

const bigStats = [
  { value: "7", label: "Years of experience" },
  { value: "6+", label: "Countries served" },
  { value: "7", label: "Days a week, holidays too" },
];

const values = [
  {
    num: "01",
    title: "Quality Over Volume",
    desc: "Every customer message deserves a proper answer. We would rather look after a few stores well.",
  },
  {
    num: "02",
    title: "Radical Transparency",
    desc: "We tell you what customers are saying, including the bad news.",
  },
  {
    num: "03",
    title: "Human-First Support",
    desc: "We believe genuine human connection in customer support is irreplaceable. We aim to solve the problem, not just close the ticket.",
  },
  {
    num: "04",
    title: "Partnership Over Service",
    desc: "We act as a strategic extension of your team — not a vendor. Your success metrics are our success metrics.",
  },
];

const workingWithUs = [
  {
    title: "We learn how you speak to customers",
    desc: "Before we start, we read your past replies and policies and agree on the tone with you. If a reply doesn't sound like your store, tell us and we'll change it.",
  },
  {
    title: "You keep the final say",
    desc: "You decide who gets a refund and what the rules are. Anything outside those rules comes to you before we answer the customer.",
  },
  {
    title: "Your passwords stay with you",
    desc: "You add us as a staff user with only the access we need, and you can remove that access at any time.",
  },
  {
    title: "One person to talk to",
    desc: "You have one point of contact, and regular updates on what customers are asking and what needs your attention.",
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.5 },
  }),
};

export default function AboutContent() {
  return (
    <>
      <PageHero
        label="About Us"
        title="The customer support company"
        titleHighlight="behind your online store"
        description="We help online stores give their customers quick, clear and friendly answers."
      />

      <section className="section">
        <div className="mission-split">
          <div>
            <div className="section-label">Our Mission</div>
            <h2>
              Support shouldn&apos;t be a <em>bottleneck</em> to growth
            </h2>
            <p>
              Good stores lose customers when replies are slow or unclear, even when
              the product is great.
            </p>
            <p>
              We take care of the inbox, the returns and refunds, and the payment
              disputes, so you can spend your time on the store.
            </p>
            <p>
              We&apos;re based in Bangladesh and have worked with clients in the
              USA, UK, Canada, Australia, the Netherlands, Germany and other
              countries.
            </p>
            <Link href="/contact" className="btn-lg btn-primary-lg !mt-10">
              Work With Us →
            </Link>
          </div>
          <div>
            <div className="big-stat-grid">
              {bigStats.map((stat, i) => (
                <motion.div
                  key={stat.label}
                  custom={i}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true }}
                  variants={fadeUp}
                  className="big-stat"
                >
                  <strong>{stat.value}</strong>
                  <span>{stat.label}</span>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <SectionHeader label="What We Stand For" title="Our core values" />
        <div className="values-grid">
          {values.map((val, i) => (
            <motion.div
              key={val.num}
              custom={i}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeUp}
              className="value-card"
            >
              <div className="value-num">{val.num}</div>
              <h3>{val.title}</h3>
              <p>{val.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="section section-alt">
        <SectionHeader
          label="Working With Us"
          title="What to expect when we join your store"
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-[1.25rem] !mt-10">
          {workingWithUs.map((item) => (
            <div key={item.title} className="value-card">
              <h3>{item.title}</h3>
              <p>{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <CtaBand
        title="Want to talk about your store?"
        description="Tell us what your customers ask most and we will suggest where we can help."
        primaryLabel="Get In Touch →"
        primaryHref="/contact"
        secondaryLabel="Explore Services"
        secondaryHref="/services"
      />
    </>
  );
}
