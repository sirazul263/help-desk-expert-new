import { loadPrefs } from "./cookieConsent";

type Fbq = {
  (...args: unknown[]): void;
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[];
  push: unknown;
  loaded: boolean;
  version: string;
  disablePushState: boolean;
  allowDuplicatePageViews: boolean;
};

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

// "HelpDeskXpert Pixel" in Meta Events Manager. A Pixel ID is public, not a secret.
const HELPDESKXPERT_PIXEL_ID = "1159983059999924";

// The env values can be placeholders, so only real-looking IDs count.
const envPixel = process.env.NEXT_PUBLIC_FB_PIXEL_ID ?? "";
export const PIXEL_ID = /^\d{10,20}$/.test(envPixel)
  ? envPixel
  : HELPDESKXPERT_PIXEL_ID;

const envGa = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? "";
export const GA_ID =
  /^G-[A-Z0-9]{6,}$/.test(envGa) && !/^G-X+$/.test(envGa) ? envGa : "";

function loadPixel() {
  if (window.fbq) return;
  const fbq = function (...args: unknown[]) {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue.push(args);
  } as Fbq;
  fbq.queue = [];
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = "2.0";
  // Page views are sent by us, so pages outside the public site are never reported.
  fbq.disablePushState = true;
  // Without this, Meta drops every page view after the first one in a visit.
  fbq.allowDuplicatePageViews = true;
  window.fbq = fbq;
  window._fbq = fbq;

  const script = document.createElement("script");
  script.async = true;
  script.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(script);

  // Stops Meta from also collecting button clicks and page details by itself.
  fbq("set", "autoConfig", false, PIXEL_ID);
  fbq("init", PIXEL_ID);
}

export function trackPageView() {
  if (!PIXEL_ID || !loadPrefs()?.marketing) return;
  loadPixel();
  window.fbq?.("consent", "grant");
  window.fbq?.("track", "PageView");
}

/** A consultation request was sent. No name, email or other form details are included. */
export function trackLead() {
  if (!PIXEL_ID || !loadPrefs()?.marketing) return;
  loadPixel();
  window.fbq?.("track", "Lead");
}

/** The visitor withdrew marketing consent. */
export function stopPixel() {
  if (!window.fbq) return;
  window.fbq("consent", "revoke");
  const root = location.hostname.replace(/^www\./, "");
  for (const name of ["_fbp", "_fbc"]) {
    document.cookie = `${name}=; Max-Age=0; path=/`;
    document.cookie = `${name}=; Max-Age=0; path=/; domain=.${root}`;
  }
}
