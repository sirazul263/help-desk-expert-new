"use client";

import { useSyncExternalStore } from "react";

export const PREFS_KEY = "hde_cookie_prefs";
const CHANGE_EVENT = "hde-cookie-prefs";

export interface CookiePrefs {
  functional: boolean;
  analytics: boolean;
  marketing: boolean;
  saved?: boolean;
  ts?: number;
}

function parse(raw: string | null): CookiePrefs | null {
  try {
    const prefs = raw ? JSON.parse(raw) : null;
    return prefs?.saved ? prefs : null;
  } catch {
    return null;
  }
}

// Used when the browser blocks localStorage, so a choice still holds for the visit.
let memory: string | null = null;

function readRaw(): string | null {
  try {
    return localStorage.getItem(PREFS_KEY) ?? memory;
  } catch {
    return memory;
  }
}

export function loadPrefs(): CookiePrefs | null {
  return parse(readRaw());
}

export function savePrefs(prefs: CookiePrefs) {
  const raw = JSON.stringify({ ...prefs, saved: true, ts: Date.now() });
  memory = raw;
  try {
    localStorage.setItem(PREFS_KEY, raw);
  } catch {
    // Kept in memory only.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** undefined while rendering on the server, null when the visitor has not chosen yet. */
export function useCookiePrefs(): CookiePrefs | null | undefined {
  const raw = useSyncExternalStore<string | null | undefined>(
    subscribe,
    readRaw,
    () => undefined,
  );
  return raw === undefined ? undefined : parse(raw);
}
