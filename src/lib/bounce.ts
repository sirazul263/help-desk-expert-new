export interface Bounce {
  /** The addresses the report names, the final one first. */
  emails: string[];
  reason: string;
}

const address = (line: string | undefined) =>
  line
    ?.replace(/^[^;]*;/, "")
    .trim()
    .replace(/^<|>$/g, "")
    .toLowerCase() ?? "";

/** What went wrong, in plain words, from a mail server's status code. */
function explainStatus(status: string, details: string): string {
  if (
    /^\d\.1\.(1|2|3|10)$/.test(status) ||
    /user unknown|no such user|does ?n[o']t exist/i.test(details)
  )
    return "The address does not exist.";
  if (/^\d\.2\.2$/.test(status) || /quota|mailbox (is )?full/i.test(details))
    return "Their mailbox is full.";
  if (/^\d\.2\.1$/.test(status)) return "The mailbox is closed.";
  if (/^\d\.7\./.test(status) || /spam|blocked|policy/i.test(details))
    return "Their mail server refused it.";
  if (/^\d\.4\./.test(status)) return "Their mail server could not be reached.";
  return "It could not be delivered.";
}

/** Reads a delivery report (RFC 3464). Delays are not failures. */
export function readBounce(source: string): Bounce[] {
  const raw = source.replace(/\r\n/g, "\n");
  // Long header lines go on in the next line, after a space.
  const blocks = raw.replace(/\n[ \t]+/g, " ").split(/\n{2,}/);
  const found: Bounce[] = [];
  for (const block of blocks) {
    const field = (name: string) =>
      block.match(new RegExp(`^${name}:\\s*(.*)$`, "im"))?.[1];
    const final = field("Final-Recipient");
    if (!final) continue;
    if (!/^failed/i.test(field("Action") ?? "")) continue;
    const status = field("Status")?.match(/\d\.\d+\.\d+/)?.[0] ?? "";
    found.push({
      emails: [address(final), address(field("Original-Recipient"))].filter(
        Boolean,
      ),
      reason: explainStatus(status, field("Diagnostic-Code") ?? ""),
    });
  }
  if (!found.length) {
    const failed = blocks[0]?.match(/^X-Failed-Recipients:\s*(.*)$/im)?.[1];
    for (const email of failed?.split(",") ?? []) {
      found.push({
        emails: [email.trim().toLowerCase()],
        reason: explainStatus("", raw.slice(0, 20_000)),
      });
    }
  }
  return found;
}
