// The play on this page load. It is only in memory: no cookie, nothing about the visitor.
let play: {
  id: string;
  percent: number;
  mobile: boolean;
  from: string;
} | null = null;
let told = false;
let last: Promise<unknown> = Promise.resolve();

function send(contact: boolean) {
  if (!play) return;
  const body = JSON.stringify({ ...play, contact });
  // One after the other, so the first one is saved before the next arrives.
  last = last.then(() =>
    fetch("/api/video-views", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {}),
  );
}

/** The site with the link that brought them here, or the name given in the link. */
function cameFrom() {
  const named = new URLSearchParams(window.location.search).get("utm_source");
  if (named) return named.slice(0, 200);
  try {
    return new URL(document.referrer).hostname;
  } catch {
    return "";
  }
}

export function startPlay() {
  play = {
    id: crypto.randomUUID(),
    percent: 0,
    mobile: window.matchMedia("(max-width: 767px)").matches,
    from: cameFrom(),
  };
  told = false;
  send(false);
}

/** Tells it each time another quarter has been watched. */
export function watched(share: number) {
  if (!play) return;
  // The last second or so is often not played.
  const percent = share >= 0.95 ? 100 : Math.floor(share * 4) * 25;
  if (percent <= play.percent) return;
  play.percent = percent;
  send(false);
}

export function openedContact() {
  if (!play || told) return;
  told = true;
  send(true);
}
