"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { Search, Plus } from "lucide-react";
import PageHero from "@/components/PageHero";
import CtaBand from "@/components/CtaBand";
import { faqSections } from "./faqData";

export default function FaqContent() {
  const [searchQuery, setSearchQuery] = useState("");
  const [openItems, setOpenItems] = useState<Set<string>>(new Set());

  const toggleItem = (key: string) => {
    setOpenItems((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const filteredSections = faqSections
    .map((section) => ({
      ...section,
      items: section.items.filter(
        (item) =>
          !searchQuery ||
          item.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.a.toLowerCase().includes(searchQuery.toLowerCase()),
      ),
    }))
    .filter((section) => section.items.length > 0);

  return (
    <>
      <PageHero
        label="FAQ"
        title="Customer support outsourcing,"
        titleHighlight="your questions answered"
        description="Straight answers about how we support online stores, from the first call to billing."
      >
        <div className="search-wrap">
          <Search />
          <input
            type="text"
            placeholder="Search questions..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </PageHero>

      <section className="section">
        <div className="faq-layout">
          {/* Sidebar Nav */}
          <nav className="faq-nav">
            <ul className="list-none">
              {faqSections.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.id}`}>{section.title}</a>
                </li>
              ))}
            </ul>
          </nav>

          {/* FAQ Content */}
          <div>
            {filteredSections.map((section) => (
              <div key={section.id} id={section.id} className="faq-section">
                <div className="faq-section-title">{section.title}</div>
                {section.items.map((item) => {
                  const key = `${section.id}-${item.q.replace(/\W+/g, "-").toLowerCase()}`;
                  const isOpen = openItems.has(key);
                  return (
                    <div
                      key={key}
                      className={`faq-item ${isOpen ? "open" : ""}`}
                    >
                      <button
                        onClick={() => toggleItem(key)}
                        aria-expanded={isOpen}
                        aria-controls={`${key}-answer`}
                        className="faq-q"
                      >
                        {item.q}
                        <span
                          className={`w-[22px] h-[22px] rounded-full bg-[rgba(255,92,53,0.12)] border border-[rgba(255,92,53,0.3)] flex items-center justify-center shrink-0 text-brand transition-transform ${isOpen ? "rotate-45 bg-[rgba(255,92,53,0.25)]" : ""}`}
                        >
                          <Plus className="w-3 h-3" />
                        </span>
                      </button>
                      {/* Always in the page so search engines can read it */}
                      <motion.div
                        id={`${key}-answer`}
                        initial={false}
                        animate={{
                          height: isOpen ? "auto" : 0,
                          opacity: isOpen ? 1 : 0,
                        }}
                        transition={{ duration: 0.25 }}
                        inert={!isOpen}
                        className="overflow-hidden"
                      >
                        <p className="pb-[1.1rem] text-[0.9rem] text-muted leading-[1.8]">
                          {item.a}
                        </p>
                      </motion.div>
                    </div>
                  );
                })}
              </div>
            ))}

            {filteredSections.length === 0 && (
              <div className="text-center text-muted text-[0.9rem] py-8">
                No questions found matching your search.{" "}
                <Link href="/contact" className="text-brand">
                  Ask us directly →
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      <CtaBand
        title="Still have questions?"
        description="Our team is happy to answer anything not covered here. Book a call or send us a message."
        primaryLabel="Contact Us →"
        primaryHref="/contact"
      />
    </>
  );
}
