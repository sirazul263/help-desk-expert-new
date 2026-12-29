import { getGoogleStatus } from "@/lib/googleMeet";
import GoogleMeetSettings from "./_GoogleMeetSettings";

const RESULTS: Record<string, { ok: boolean; text: string }> = {
  connected: { ok: true, text: "Google is connected." },
  cancelled: { ok: false, text: "You cancelled on Google's page. Nothing changed." },
  keys: {
    ok: false,
    text: "Google did not accept the client ID or secret. Enter them again.",
  },
  permission: {
    ok: false,
    text: "Calendar access was not ticked on Google's page. Connect again and tick it.",
  },
  failed: { ok: false, text: "Could not connect to Google. Please try again." },
};

export default async function GoogleMeetPage({
  searchParams,
}: {
  searchParams: Promise<{ result?: string }>;
}) {
  const [{ result }, status] = await Promise.all([
    searchParams,
    getGoogleStatus(),
  ]);
  return (
    <GoogleMeetSettings
      initial={status}
      message={(typeof result === "string" && RESULTS[result]) || null}
    />
  );
}
