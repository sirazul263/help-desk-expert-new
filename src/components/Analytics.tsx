"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { useCookiePrefs } from "@/lib/cookieConsent";
import { GA_ID, stopPixel, trackPageView } from "@/lib/tracking";

/** Google Analytics and Meta Pixel. Each loads only after the visitor allows it. */
export default function Analytics() {
  const pathname = usePathname();
  const prefs = useCookiePrefs();
  const analytics = !!prefs?.analytics;
  const marketing = !!prefs?.marketing;

  useEffect(() => {
    if (marketing) trackPageView();
    else stopPixel();
  }, [marketing, pathname]);

  if (!GA_ID || !analytics) return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
        strategy="afterInteractive"
      />
      <Script id="ga-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${GA_ID}', { page_path: window.location.pathname });
        `}
      </Script>
    </>
  );
}
