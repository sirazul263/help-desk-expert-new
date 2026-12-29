"use client";

import Link from "next/link";
import { savePrefs, useCookiePrefs } from "@/lib/cookieConsent";
import { GA_ID, PIXEL_ID } from "@/lib/tracking";

export default function CookieBanner() {
  const prefs = useCookiePrefs();

  // Nothing to ask about without a tracker, or once the visitor has chosen.
  if ((!PIXEL_ID && !GA_ID) || prefs !== null) return null;

  const choose = (allow: boolean) =>
    savePrefs({ functional: allow, analytics: allow, marketing: allow });

  return (
    <section className="cookie-banner" aria-label="Cookie choices">
      <p>
        We&apos;d like to use cookies to see how visitors find us and to measure
        our ads. They stay off unless you accept.{" "}
        <Link href="/cookie-policy">Cookie Policy</Link>
      </p>
      <div className="cookie-banner-actions">
        <button type="button" onClick={() => choose(false)}>
          Reject
        </button>
        <button type="button" onClick={() => choose(true)}>
          Accept
        </button>
      </div>
    </section>
  );
}
