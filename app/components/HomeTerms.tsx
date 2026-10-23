"use client";

import { useState, useSyncExternalStore } from "react";
import { NOTICE_VERSION, preferenceChanged, readBrowserValue, subscribePreferences } from "../../lib/measurement";

const readTerms = () => readBrowserValue("papershapers:terms");
const serverTerms = () => null;

export function HomeTerms() {
  const accepted = useSyncExternalStore(subscribePreferences, readTerms, serverTerms) === NOTICE_VERSION;
  const [error, setError] = useState(false);
  return <section className="measurement-panel" aria-labelledby="home-terms-title">
    <p className="kicker">Before you begin</p><h2 id="home-terms-title">Practice with informed judgement.</h2>
    <p>This is a proof of concept. AI practice papers and feedback can be wrong and need your judgement. A parent, guardian or school should review use by a child. Read our <a href="/terms">terms</a> and <a href="/privacy">privacy notice</a>.</p>
    <p>Optional analytics is a separate choice. Accepting these terms does not enable it.</p>
    <button type="button" className="button button--dark" disabled={accepted} onClick={() => {
      try { localStorage.setItem("papershapers:terms", NOTICE_VERSION); preferenceChanged(); }
      catch { setError(true); }
    }}>{accepted ? "Terms accepted on this browser" : "I have read and accept the terms"}</button>
    {error && <p role="status">Your browser could not save the acknowledgement. You can still read the terms.</p>}
  </section>;
}
