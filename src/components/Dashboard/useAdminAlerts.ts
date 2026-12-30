"use client";

import { useQuery } from "@tanstack/react-query";

export interface Alert {
  id: string;
  type?: string;
  text: string;
  url?: string;
  createdAt?: string;
}

/** Sent to the page when a check has brought in new email. */
export const MAIL_EVENT = "admin:new-mail";

async function load(): Promise<{ notifications: Alert[]; replies: Alert[] }> {
  const res = await fetch("/api/notifications");
  if (!res.ok) throw new Error("Failed to load notifications");
  return res.json();
}

export function useAdminAlerts() {
  return useQuery({
    queryKey: ["notifications"],
    queryFn: load,
    staleTime: 30_000,
  });
}
