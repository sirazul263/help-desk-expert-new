import { ContactColumn, ContactFields, Draft } from "@/lib/contactTypes";

export interface Template extends Draft {
  id: string;
  name: string;
}

export interface FollowUp {
  templateId: string | null;
  days: number;
}

type Person = Omit<ContactFields, "email"> & {
  email: string | null;
  extra: Record<string, string>;
};

const BLANK = /\{([^{}\n]{1,40})\}/g;

/** The words that can stand between { and } in a template. */
export function blanks(columns: ContactColumn[]): string[] {
  return ["name", "website", ...columns.map((c) => c.name), "subject"];
}

/** Puts the contact's details in a template. `missing` lists what has no value. */
export function fillTemplate(
  template: Draft,
  person: Person,
  columns: ContactColumn[],
  /** Subject of the last email to them, for a follow-up. */
  lastSubject = "",
): Draft & { missing: string[] } {
  const values = new Map<string, string>([
    ...columns.map(
      (c) => [c.name.toLowerCase(), person.extra[c.id] ?? ""] as const,
    ),
    ["name", person.name],
    ["website", person.website],
    ["email", person.email ?? ""],
    ["phone", person.phone],
    ["subject", lastSubject.replace(/^(re:\s*)+/i, "")],
  ]);
  const missing = new Set<string>();
  const put = (text: string) =>
    text.replace(BLANK, (whole, key: string) => {
      const value = values.get(key.trim().toLowerCase());
      if (value) return value;
      missing.add(key.trim());
      return whole;
    });
  const subject = put(template.subject);
  const text = put(template.text);
  return { subject, text, design: template.design, missing: [...missing] };
}

/** Blanks that are still in an email that is about to go out. */
export function leftBlank(draft: Draft): string[] {
  return [
    ...new Set(
      [...`${draft.subject}\n${draft.text}`.matchAll(BLANK)].map((m) => m[0]),
    ),
  ];
}

const SIGN_OFF = `Shezan Mahmud
HelpDeskXpert
helpdeskxpert.com
Pachuria, Rajbari 7711, Bangladesh`;

export const EXAMPLES: Omit<Template, "id">[] = [
  {
    name: "First email to an agency",
    design: false,
    subject: "Customer support for clients of {name}",
    text: `Hi {name} team,

I run HelpDeskXpert. We answer customer emails for Shopify stores, handle returns and refunds, and help with payment disputes.

Do any of your clients ask who could take over their customer support after launch? We could be the team you send them to.

Would a 15 minute call next week suit you?

${SIGN_OFF}

If this isn't for you, reply "no" and I won't write again.`,
  },
  {
    name: "Follow-up",
    design: false,
    subject: "Re: {subject}",
    text: `Hi {name} team,

I wrote last week about customer support for your store clients. Is this something you would look at now, or should I ask again later in the year?

${SIGN_OFF}

If this isn't for you, reply "no" and I won't write again.`,
  },
];
