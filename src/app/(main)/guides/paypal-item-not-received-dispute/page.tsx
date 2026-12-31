import type { Metadata } from "next";
import Link from "next/link";
import CopyText from "@/components/CopyText";
import CtaBand from "@/components/CtaBand";
import JsonLd from "@/components/JsonLd";
import { guideDate, GUIDES } from "@/lib/guides";

const BASE_URL = "https://www.helpdeskxpert.com";
const guide = GUIDES.find(
  (g) => g.slug === "paypal-item-not-received-dispute",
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

const HELP = "https://www.paypal.com/us/cshelp/article/HELP1083";
const PROOF = "https://www.paypal.com/us/cshelp/article/HELP177";
const CLOSING = "https://www.paypal.com/us/cshelp/article/HELP257";
const SELLER = "https://www.paypal.com/us/legalhub/paypal/seller-protection";
const BUYER = "https://www.paypal.com/us/legalhub/paypal/buyer-protection";

const contents = [
  ["deadlines", "The deadlines"],
  ["proof", "What PayPal accepts as proof"],
  ["replies", "What to reply"],
  ["refund", "When to refund instead"],
  ["mistakes", "Mistakes that lose the case"],
  ["prevent", "How to get fewer of them"],
  ["questions", "Common questions"],
];

const deadlines = [
  ["Buyer opens a dispute", "Up to 180 days after paying", BUYER],
  ["You reply", "Within 10 days of the dispute being opened", HELP],
  ["You and the buyer talk", "Up to 20 days, then it closes by itself", HELP],
  ["Either of you makes it a claim", "Within those same 20 days", HELP],
  ["PayPal decides a claim", "Usually within 10 days, sometimes longer", HELP],
];

const replies = [
  {
    title: "Tracking says delivered",
    todo: "Attach the proof of delivery, not only the tracking number. Then help the buyer look for the parcel. Many are with a neighbour, at a reception desk or in a safe place.",
    text: `Hi [name],

I'm sorry you can't find your parcel. [Carrier] marked it as delivered on [date] to [city and postcode], tracking number [number]. The delivery confirmation is attached.

Could you please check with your neighbours or building reception, and around your door? If it still doesn't turn up, reply here and I will open an enquiry with [carrier] the same day.

[Your name], [store]`,
  },
  {
    title: "Still on its way",
    todo: "Say where the parcel is and give one date. Offer a clear next step for when that date passes, and keep to it.",
    text: `Hi [name],

I'm sorry for the wait. Your order was sent on [date] with [carrier], tracking number [number]. The last scan was in [place] on [date], and it is expected by [date].

If it hasn't arrived by then, tell me here and I will send a replacement or refund you in full, whichever you prefer.

[Your name], [store]`,
  },
  {
    title: "No tracking updates, or lost",
    todo: "Don't ask the buyer to wait again and again. Settle it with the buyer, and claim the cost from the carrier yourself.",
    text: `Hi [name],

I'm sorry, it looks like your parcel is lost. It hasn't been scanned since [date], and you shouldn't have to wait any longer.

Would you like a full refund, or a replacement sent today? Tell me which you prefer and I will do it straight away.

[Your name], [store]`,
  },
  {
    title: "The address was wrong",
    todo: "Compare the delivery address with the one on PayPal's Transaction Details page. If you sent it somewhere else, you may lose Seller Protection.",
    text: `Hi [name],

I checked your order. It was sent to the address given at checkout: [address]. Tracking number [number], sent on [date].

Is that address correct? If something is missing, I will ask [carrier] whether the parcel can be brought back. Once it is back with us, I can refund you, and you can order again with the right address.

[Your name], [store]`,
  },
  {
    title: "You haven't sent it yet",
    todo: "Be honest and offer the refund first. Sending it late without asking can leave you without the item and without the money.",
    text: `Hi [name],

I'm sorry, your order hasn't left us yet because [short reason]. I should have told you sooner.

I can refund you in full today. If you would still like the item, I can send it on [date] with tracking. Which would you prefer?

[Your name], [store]`,
  },
];

const faqs = [
  {
    q: "Is a tracking number enough to win?",
    a: "Often not by itself. For Seller Protection on an item not received claim, PayPal asks for proof of delivery: a delivered status, the date, and an address that matches the Transaction Details page.",
  },
  {
    q: "Do I still need a signature for orders over $750?",
    a: "For payments processed before 26 January 2026, yes. For later payments PayPal US says it is no longer mandatory, but still recommends it. Outside the US, check the rules for your country.",
  },
  {
    q: "What if the buyer went to their bank instead of PayPal?",
    a: "Then it is a card chargeback, not a PayPal dispute. PayPal US does not cover item not received chargebacks under Seller Protection. Follow the deadline shown on that case.",
  },
  {
    q: "Can I ask the buyer to close the dispute?",
    a: "Only after they have the parcel or the refund. A closed dispute can't be opened again, so asking earlier looks unfair and can make the buyer escalate.",
  },
  {
    q: "Is my PayPal account frozen during a dispute?",
    a: "PayPal puts the disputed amount on hold. It says you can keep using your account as usual.",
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

export default function PayPalItemNotReceivedGuide() {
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
            PayPal item not received dispute:{" "}
            <em className="not-italic text-brand">what to reply</em>
          </h1>
          <p className="guide-meta">
            By HelpDeskXpert · Updated {guideDate(guide.updated)} ·{" "}
            {guide.minutes} min read
          </p>
        </header>

        <div className="guide-answer">
          <h2>The short answer</h2>
          <p>
            Reply in PayPal&apos;s Resolution Center within <b>10 days</b>. If
            the parcel was delivered, attach proof of delivery with your first
            reply. If it is lost or was never sent, offer a refund or a
            replacement.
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

        <section id="deadlines">
          <h2>The deadlines</h2>
          <p>
            The 10 days matter most. If you don&apos;t reply in that time and
            the buyer turns the dispute into a claim, PayPal decides for the
            buyer.
          </p>
          <div className="guide-table">
            <table>
              <thead>
                <tr>
                  <th>What happens</th>
                  <th>When</th>
                </tr>
              </thead>
              <tbody>
                {deadlines.map(([what, when, href]) => (
                  <tr key={what}>
                    <td>{what}</td>
                    <td>
                      {when} (<Source href={href}>source</Source>)
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            A dispute is still a conversation between you and the buyer. In a
            claim, PayPal reads both sides and decides. It is easier to settle
            things before that.
          </p>
        </section>

        <section id="proof">
          <h2>What PayPal accepts as proof</h2>
          <p>
            Proof of <b>shipment</b> shows you sent it. Proof of <b>delivery</b>{" "}
            shows it arrived. For this kind of claim,{" "}
            <Source href={SELLER}>PayPal&apos;s Seller Protection</Source> asks
            for proof of delivery from the shipping company, with:
          </p>
          <ul>
            <li>a tracking number that can be checked online</li>
            <li>a &ldquo;delivered&rdquo; status and the date</li>
            <li>
              an address that matches the one on PayPal&apos;s Transaction
              Details page
            </li>
            <li>at least the city and state or country, or the postcode</li>
          </ul>
          <p>
            <b>Expensive orders:</b> for payments processed before 26 January
            2026 and over $750, PayPal US requires a signature. For later
            payments it is{" "}
            <Source href={PROOF}>recommended, but not mandatory</Source>. We
            would still pay for one on orders you can&apos;t afford to lose.
          </p>
          <p className="guide-note">
            Put everything in your <b>first</b> reply. PayPal shares it with the
            buyer and keeps it on the case. If the buyer escalates, it{" "}
            <Source href={HELP}>won&apos;t ask you for it again</Source>.
          </p>
        </section>

        <section id="replies">
          <h2>What to reply, by what the tracking says</h2>
          <p>
            Check the tracking first, then use the reply that fits. Change the
            parts in [brackets], and only promise what you will really do.
          </p>
          {replies.map((r, i) => (
            <div key={r.title} className="guide-reply">
              <h3>
                {i + 1}. {r.title}
              </h3>
              <p>{r.todo}</p>
              <CopyText label={`Reply ${i + 1}`} text={r.text} />
            </div>
          ))}
        </section>

        <section id="refund">
          <h2>When to refund instead</h2>
          <p>
            Fighting is not always worth it. A refund is usually better when:
          </p>
          <ul>
            <li>the carrier can&apos;t show that it was delivered</li>
            <li>it went to a different address from the one on PayPal</li>
            <li>the order is small and the case would take you an hour</li>
            <li>you know the parcel is lost</li>
          </ul>
          <p>
            Refund the original PayPal payment, not with a new one, so the
            refund is easy to prove. Then say in the case that you have done it.
          </p>
        </section>

        <section id="mistakes">
          <h2>Mistakes that lose the case</h2>
          <ul>
            <li>
              <b>Answering only by email.</b> PayPal judges what is in the
              Resolution Center. Reply there, even if you have already emailed.
            </li>
            <li>
              <b>Sending a link and nothing else.</b> Attach the delivery
              confirmation, and say what it shows.
            </li>
            <li>
              <b>Posting a replacement without tracking.</b> Then you have two
              parcels and no proof.
            </li>
            <li>
              <b>Changing the delivery address in a chat.</b>{" "}
              <Source href={PROOF}>PayPal suggests</Source> a refund and a new
              payment with the right address.
            </li>
            <li>
              <b>Blaming the buyer.</b> Most people are worried about their
              money, not trying to cheat you.
            </li>
          </ul>
        </section>

        <section id="prevent">
          <h2>How to get fewer of them</h2>
          <ul>
            <li>Send the tracking number as soon as the parcel leaves.</li>
            <li>
              Write honest delivery times on the product page and at checkout.
            </li>
            <li>
              Write to the buyer first when a parcel is late. Don&apos;t wait
              for them to ask.
            </li>
            <li>
              Answer &ldquo;Where is my order?&rdquo; emails within a day,
              weekends included. A buyer who gets no answer opens a dispute.
            </li>
          </ul>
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
            Rules checked on PayPal US on {guideDate(guide.updated)}. They can
            change and may differ in your country, so go by the dates on your
            own case. This is general information, not legal advice.
          </p>
          <p>
            Sources: <Source href={HELP}>handling a dispute</Source>,{" "}
            <Source href={PROOF}>proving that you sent it</Source>,{" "}
            <Source href={CLOSING}>how disputes close</Source>,{" "}
            <Source href={SELLER}>Seller Protection</Source>,{" "}
            <Source href={BUYER}>Purchase Protection</Source>.
          </p>
          <p>
            Want someone to do this for you? See our{" "}
            <Link href="/payment-dispute-help">payment dispute help</Link>.
          </p>
        </div>
      </article>

      <CtaBand
        title="Too many disputes to answer?"
        description="We gather the evidence and write the reply. You approve it before it goes in."
        primaryLabel="Book a Free Consultation →"
        primaryHref="/contact"
      />
    </>
  );
}
