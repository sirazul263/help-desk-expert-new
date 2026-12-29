/** Returns the cleaned link if it is a Google Meet or Zoom link, otherwise null. */
export function parseMeetingLink(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  if (!text || text.length > 500) return null;

  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }

  const allowed =
    url.hostname === "meet.google.com" ||
    /(^|\.)zoom\.(us|com)$/.test(url.hostname);
  if (!allowed || url.pathname === "/" || url.username || url.port) return null;

  url.protocol = "https:";
  return url.toString();
}

export function meetingProvider(link: string): "Google Meet" | "Zoom" {
  return new URL(link).hostname === "meet.google.com" ? "Google Meet" : "Zoom";
}
