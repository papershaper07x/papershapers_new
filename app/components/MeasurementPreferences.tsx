"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { canMeasure, NOTICE_VERSION, parsePreference, PREFERENCE_KEY, preferenceChanged, readBrowserValue, STORAGE_BLOCKED, subscribePreferences } from "../../lib/measurement";
import { installPublicMonitoring } from "../../lib/browser-monitoring";

const readSavedPreference = () => readBrowserValue(PREFERENCE_KEY);
const serverPreference = () => null;

export function MeasurementPreferences({ tokens, betterStackToken }: { tokens: { home: string; study: string; nearby: string }; betterStackToken: string }) {
  const pathname = usePathname();
  const token = pathname.startsWith("/papershapers") ? tokens.study : pathname.startsWith("/noticeboard") ? tokens.nearby : tokens.home;
  const search = useSearchParams().toString();
  const documentKey = pathname + (search ? `?${search}` : "");
  const rawPreference = useSyncExternalStore(subscribePreferences, readSavedPreference, serverPreference);
  const [open, setOpen] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const preference = storageError ? false : parsePreference(rawPreference)?.accepted ?? null;
  const measuredDocument = useRef<string | null>(null);

  useEffect(() => {
    function changed(event: StorageEvent) {
      if (event.key !== PREFERENCE_KEY && event.key !== null) return;
      const accepted = parsePreference(event.newValue)?.accepted ?? null;
      if (measuredDocument.current && accepted !== true) window.location.reload();
    }
    window.addEventListener("storage", changed);
    return () => window.removeEventListener("storage", changed);
  }, []);

  useLayoutEffect(() => {
    // End long-lived vendor scripts when leaving the consented public document.
    if (measuredDocument.current && measuredDocument.current !== documentKey) window.location.reload();
  }, [documentKey]);

  useEffect(() => {
    if ((!token && !betterStackToken) || preference !== true || measuredDocument.current || !canMeasure(pathname, window.location.search)
      || ("globalPrivacyControl" in navigator && navigator.globalPrivacyControl === true) || navigator.doNotTrack === "1") return;
    measuredDocument.current = documentKey;
    installPublicMonitoring(token, betterStackToken);
  }, [pathname, documentKey, preference, token, betterStackToken]);

  function choose(accepted: boolean) {
    try {
      localStorage.setItem(PREFERENCE_KEY, JSON.stringify({ version: NOTICE_VERSION, accepted, updatedAt: Date.now() }));
      preferenceChanged();
    } catch {
      setStorageError(true);
      setOpen(true);
      if (measuredDocument.current) {
        // If an existing choice cannot be overwritten, end this document on
        // a query-bearing URL, which cannot start measurement on reload.
        const url = new URL(window.location.href);
        url.searchParams.set("measurement", "off");
        window.location.replace(url.href);
      }
      return;
    }
    setOpen(false);
    if (measuredDocument.current) window.location.reload();
  }

  return <aside className="measurement-preferences" aria-label="Privacy choices">
    <button type="button" className="measurement-toggle" onClick={() => setOpen(!open)} aria-expanded={open}>Privacy choices</button>
    {(open || (pathname === "/" && preference === null)) && <section className="measurement-panel" aria-labelledby="measurement-title">
      <p className="kicker">Your choice</p>
      <h2 id="measurement-title">Help us measure public visits.</h2>
      <p>Optional Cloudflare analytics measures public visits and loading performance. Better Stack helps diagnose browser errors on the same selected public pages and may use session cookies. Screen recording and interaction capture are switched off. Neither integration identifies your account or collects your answers. You can use the site without accepting.</p>
      <p><a href="/terms">Terms</a> · <a href="/privacy">Privacy</a> · <a href="/cookies">Cookies and storage</a></p>
      {!token && !betterStackToken && <p>Optional measurement is not configured yet.</p>}
      {(storageError || rawPreference === STORAGE_BLOCKED) && <p role="status">This browser could not save your choice. Optional measurement stays off.</p>}
      <div className="measurement-actions"><button type="button" onClick={() => choose(false)}>Continue without analytics</button><button type="button" onClick={() => choose(true)}>Allow optional analytics</button></div>
    </section>}
  </aside>;
}
