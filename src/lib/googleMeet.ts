import {
  createCipheriv,
  createDecipheriv,
  hkdfSync,
  randomBytes,
  randomUUID,
} from "crypto";
import { prisma } from "@/lib/prisma";

// Must match the redirect address saved in Google Cloud, character for character.
export const GOOGLE_REDIRECT_URI =
  "https://www.helpdeskxpert.com/api/admin/google/callback";
export const GOOGLE_STATE_COOKIE = "google_meet_state";
const CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.events";
const CALL_MINUTES = 30;

// The connection is kept as one row in the existing accounts table:
// access_token holds the encrypted client ID and secret, refresh_token the
// encrypted Google permission, and session_state the connected email.
const ROW = {
  provider_providerAccountId: {
    provider: "google-meet",
    providerAccountId: "site",
  },
};

/** An error whose message is safe and useful to show in the admin panel. */
export class GoogleMeetError extends Error {}

function encryptionKey(): Buffer {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not set");
  return Buffer.from(hkdfSync("sha256", secret, "", "google-meet", 32));
}

export function encrypt(text: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const data = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64");
}

export function decrypt(value: string): string {
  const raw = Buffer.from(value, "base64");
  const decipher = createDecipheriv(
    "aes-256-gcm",
    encryptionKey(),
    raw.subarray(0, 12),
  );
  decipher.setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([
    decipher.update(raw.subarray(28)),
    decipher.final(),
  ]).toString("utf8");
}

interface Keys {
  clientId: string;
  clientSecret: string;
}

async function loadConnection() {
  const row = await prisma.account.findUnique({ where: ROW });
  if (!row?.access_token) return null;
  try {
    return {
      keys: JSON.parse(decrypt(row.access_token)) as Keys,
      refreshToken: row.refresh_token ? decrypt(row.refresh_token) : null,
    };
  } catch {
    throw new GoogleMeetError(
      "The saved Google keys can't be read. Enter them again on the Google Meet page.",
    );
  }
}

/** Never includes the keys themselves. */
export async function getGoogleStatus() {
  const row = await prisma.account.findUnique({
    where: ROW,
    select: { access_token: true, refresh_token: true, session_state: true },
  });
  return {
    hasKeys: !!row?.access_token,
    connected: !!row?.refresh_token,
    email: row?.refresh_token ? row.session_state : null,
  };
}

export async function saveGoogleKeys(userId: string, keys: Keys) {
  const access_token = encrypt(JSON.stringify(keys));
  // New keys make the old permission useless, so it is cleared.
  const reset = { access_token, refresh_token: null, session_state: null };
  await prisma.account.upsert({
    where: ROW,
    create: {
      ...ROW.provider_providerAccountId,
      userId,
      type: "oauth",
      ...reset,
    },
    update: { userId, ...reset },
  });
}

export async function removeGoogle() {
  const connection = await loadConnection().catch(() => null);
  if (connection?.refreshToken) {
    await fetch("https://oauth2.googleapis.com/revoke", {
      method: "POST",
      body: new URLSearchParams({ token: connection.refreshToken }),
      signal: AbortSignal.timeout(10_000),
    }).catch(() => null);
  }
  await prisma.account.deleteMany({ where: ROW.provider_providerAccountId });
}

export async function googleConsentUrl(state: string): Promise<string | null> {
  const connection = await loadConnection();
  if (!connection) return null;
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: connection.keys.clientId,
    redirect_uri: GOOGLE_REDIRECT_URI,
    response_type: "code",
    scope: `openid email ${CALENDAR_SCOPE}`,
    access_type: "offline",
    prompt: "consent select_account",
    state,
  }).toString();
  return url.toString();
}

async function requestToken(params: Record<string, string>) {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams(params),
    signal: AbortSignal.timeout(10_000),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}

export type ConnectResult = "connected" | "keys" | "permission" | "failed";

export async function finishGoogleConnect(
  code: string,
): Promise<ConnectResult> {
  const connection = await loadConnection();
  if (!connection) return "keys";

  const { ok, data } = await requestToken({
    client_id: connection.keys.clientId,
    client_secret: connection.keys.clientSecret,
    code,
    grant_type: "authorization_code",
    redirect_uri: GOOGLE_REDIRECT_URI,
  });
  if (!ok) {
    console.error("Google connect failed:", data.error);
    return data.error === "invalid_client" ? "keys" : "failed";
  }
  // People can untick single permissions on Google's screen.
  if (!String(data.scope).split(" ").includes(CALENDAR_SCOPE)) {
    return "permission";
  }
  if (!data.refresh_token) return "failed";

  let email: string | null = null;
  try {
    // Came straight from Google over HTTPS, and is only used as a label.
    const payload = String(data.id_token).split(".")[1];
    email = JSON.parse(Buffer.from(payload, "base64url").toString()).email;
  } catch {}

  await prisma.account.update({
    where: ROW,
    data: { refresh_token: encrypt(data.refresh_token), session_state: email },
  });
  return "connected";
}

/** Adds the call to the connected calendar and returns its Meet link. */
export async function createMeetLink(call: {
  title: string;
  description: string;
  start: Date;
}): Promise<string> {
  const connection = await loadConnection();
  if (!connection?.refreshToken) {
    throw new GoogleMeetError(
      "Google is not connected. Connect it on the Google Meet page, or paste a link.",
    );
  }

  const token = await requestToken({
    client_id: connection.keys.clientId,
    client_secret: connection.keys.clientSecret,
    refresh_token: connection.refreshToken,
    grant_type: "refresh_token",
  });
  if (!token.ok) {
    console.error("Google token refresh failed:", token.data.error);
    throw new GoogleMeetError(
      token.data.error === "invalid_grant" ||
        token.data.error === "invalid_client"
        ? "The Google connection has stopped working. Connect again on the Google Meet page, or paste a link."
        : "Google did not respond properly. Try again, or paste a link.",
    );
  }

  const headers = {
    Authorization: `Bearer ${token.data.access_token}`,
    "Content-Type": "application/json",
  };
  const events =
    "https://www.googleapis.com/calendar/v3/calendars/primary/events";
  const end = new Date(call.start.getTime() + CALL_MINUTES * 60_000);
  let res = await fetch(`${events}?conferenceDataVersion=1&sendUpdates=none`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      summary: call.title,
      description: call.description,
      start: { dateTime: call.start.toISOString() },
      end: { dateTime: end.toISOString() },
      conferenceData: {
        createRequest: {
          requestId: randomUUID(),
          conferenceSolutionKey: { type: "hangoutsMeet" },
        },
      },
    }),
    signal: AbortSignal.timeout(15_000),
  });

  // The Meet link can be ready a moment after the event itself.
  for (let attempt = 0; ; attempt++) {
    const event = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.error("Google Calendar error:", event.error?.message);
      throw new GoogleMeetError(
        "Google could not create the meeting. Try again, or paste a link.",
      );
    }
    if (event.hangoutLink) return event.hangoutLink;
    if (attempt === 3 || !event.id) {
      throw new GoogleMeetError(
        "Google did not give a Meet link. Paste a link instead.",
      );
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
    res = await fetch(`${events}/${encodeURIComponent(event.id)}`, {
      headers,
      signal: AbortSignal.timeout(10_000),
    });
  }
}
