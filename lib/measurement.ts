export const NOTICE_VERSION = "2026-10-24";
export const PREFERENCE_KEY = "papershapers:measurement:v1";
export const STORAGE_BLOCKED = "storage-blocked";

export function readBrowserValue(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return STORAGE_BLOCKED; }
}

export function subscribePreferences(changed: () => void) {
  window.addEventListener("storage", changed);
  window.addEventListener("papershapers:preferences", changed);
  return () => {
    window.removeEventListener("storage", changed);
    window.removeEventListener("papershapers:preferences", changed);
  };
}

export function preferenceChanged() {
  window.dispatchEvent(new Event("papershapers:preferences"));
}

// Exact public landing paths only. No IDs, search, drafts, accounts or forms.
const measuredPaths = new Set(["/", "/papershapers", "/papershapers/how-it-works", "/papershapers/study-guide", "/noticeboard", "/noticeboard/guides"]);

export function canMeasure(path: string, search: string) {
  return measuredPaths.has(path) && !search;
}

export type MeasurementPreference = { version: string; accepted: boolean; updatedAt: number };

export function parsePreference(raw: string | null): MeasurementPreference | null {
  try {
    const value = JSON.parse(raw || "null");
    if (value?.version === NOTICE_VERSION && typeof value.accepted === "boolean" && Number.isFinite(value.updatedAt)
      && value.updatedAt <= Date.now() && Date.now() - value.updatedAt < 180 * 86400000) return value;
  } catch { /* Invalid/blocked storage leaves optional measurement off. */ }
  return null;
}
