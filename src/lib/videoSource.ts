const KNOWN: [RegExp, string][] = [
  [/(^|\.)(facebook\.com|fb\.com|fb\.me)$|^(facebook|fb)$/, "Facebook"],
  [/(^|\.)instagram\.com$|^(instagram|ig)$/, "Instagram"],
  [/(^|\.)(linkedin\.com|lnkd\.in)$|^linkedin$/, "LinkedIn"],
  [/(^|\.)(youtube\.com|youtu\.be)$|^youtube$/, "YouTube"],
  [/(^|\.)(whatsapp\.com|wa\.me)$|^whatsapp$/, "WhatsApp"],
  [
    /^com\.google\.android\.gm$|^mail\.|^outlook\.|privateemail\.com$|^(email|newsletter)$/,
    "Email",
  ],
  [/(^|\.)google\.[a-z.]+$|^google$/, "Google"],
  [/(^|\.)bing\.com$|^bing$/, "Bing"],
  [/(^|\.)(twitter\.com|x\.com|t\.co)$|^twitter$/, "X (Twitter)"],
];

/** "l.facebook.com" becomes "Facebook". Our own pages and nonsense become "". */
export function sourceName(from: string): string {
  const site = from
    .trim()
    .toLowerCase()
    .replace(/^www\./, "");
  if (!/^[a-z0-9.-]{1,80}$/.test(site)) return "";
  if (/(^|\.)helpdeskxpert\.com$|^localhost$/.test(site)) return "";
  return KNOWN.find(([like]) => like.test(site))?.[1] ?? site;
}
