import { canMeasure } from "./measurement";

// Public application/beacon identifiers supplied by the operator. These are
// intended to ship to browsers, unlike model API tokens in backend/.env.
export const DEFAULT_BETTERSTACK_TOKEN = "rrncAWYSJVqsTyTbjhVbVgHh";
export const DEFAULT_HOME_ANALYTICS_TOKEN = "6fef3687c36f4a2882f3cb7cdd0ac6b5";

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" ? value as Record<string, unknown> : {};
}

export function scrubBrowserError(value: unknown, origin: string) {
  const event = record(value);
  const exceptions = record(event.exception).values;
  const error = record(Array.isArray(exceptions) ? exceptions[0] : null);
  const frames = record(error.stacktrace).frames;
  const safeFrames = (Array.isArray(frames) ? frames : []).slice(-30).flatMap(value => {
    const frame = record(value);
    if (typeof frame.filename !== "string") return [];
    try {
      const url = new URL(frame.filename);
      if (url.origin !== origin || !url.pathname.startsWith("/_next/static/")) return [];
      return [{ filename: url.origin + url.pathname,
        ...(Number.isInteger(frame.lineno) && Number(frame.lineno) > 0 ? { lineno: frame.lineno } : {}),
        ...(Number.isInteger(frame.colno) && Number(frame.colno) >= 0 ? { colno: frame.colno } : {}) }];
    } catch { return []; }
  });
  const knownTypes = new Set(["Error", "TypeError", "RangeError", "ReferenceError", "SyntaxError", "URIError", "EvalError"]);
  return {
    ...(typeof event.event_id === "string" && /^[a-f0-9]{32}$/i.test(event.event_id) ? { event_id: event.event_id } : {}),
    platform: "javascript", level: "error",
    exception: { values: [{ type: typeof error.type === "string" && knownTypes.has(error.type) ? error.type : "Error", value: "Public page browser error", stacktrace: { frames: safeFrames } }] },
  };
}

type BetterStackQueue = {
  (...args: unknown[]): void;
  q?: unknown[][];
  l?: number;
};

export function installPublicMonitoring(analyticsToken: string, betterStackToken: string) {
  if (analyticsToken && !document.getElementById("papershapers-cloudflare")) {
    const script = document.createElement("script");
    script.id = "papershapers-cloudflare";
    script.src = "https://static.cloudflareinsights.com/beacon.min.js";
    script.type = "module";
    script.dataset.cfBeacon = JSON.stringify({ token: analyticsToken, spa: false });
    document.head.appendChild(script);
  }
  if (betterStackToken && !document.getElementById("papershapers-betterstack")) {
    const browser = window as unknown as { betterstack?: BetterStackQueue };
    const betterstack: BetterStackQueue = browser.betterstack || ((...args: unknown[]) => {
      betterstack.q ??= [];
      betterstack.q.push(args);
    });
    browser.betterstack = betterstack;
    betterstack.l = Date.now();
    betterstack("config", { autoPageview: false, sentry: {
      sendDefaultPii: false,
      tracesSampleRate: 0,
      beforeBreadcrumb: () => null,
      beforeSend: (event: unknown) => canMeasure(window.location.pathname, window.location.search) ? scrubBrowserError(event, window.location.origin) : null,
    } });
    betterstack("init", { environment: "production", autoPageview: false });
    const script = document.createElement("script");
    script.id = "papershapers-betterstack";
    script.async = true;
    script.crossOrigin = "anonymous";
    script.src = `https://betterstack.net/b.js?t=${encodeURIComponent(betterStackToken)}`;
    // Same head placement as the supplied bootstrap; consent is checked first.
    document.head.appendChild(script);
  }
}
