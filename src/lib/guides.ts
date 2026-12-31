export interface Guide {
  slug: string;
  title: string;
  description: string;
  topic: string;
  minutes: number;
  /** Days like "2026-12-31". */
  published: string;
  updated: string;
}

export const GUIDES: Guide[] = [
  {
    slug: "outsourced-customer-support-cost",
    title: "How Much Does Outsourced Customer Support Cost?",
    description:
      "Outsourced help desk pricing for online stores: rates per hour, per agent and per ticket, the extra fees to ask about, and what hiring costs instead.",
    topic: "Costs and planning",
    minutes: 6,
    published: "2026-12-31",
    updated: "2026-12-31",
  },
  {
    slug: "paypal-item-not-received-dispute",
    title: "PayPal Item Not Received Dispute: What to Reply",
    description:
      "How online stores should answer a PayPal item not received dispute: the deadlines, the proof PayPal accepts, and five replies you can copy.",
    topic: "Payment disputes",
    minutes: 6,
    published: "2026-12-31",
    updated: "2026-12-31",
  },
];

export const guideDate = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
