"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

const endpoint = "/api/study/gemini-credential";

async function readStatus(response: Response) {
  const data = await response.json().catch(() => null);
  if (!response.ok || typeof data?.connected !== "boolean") {
    throw new Error(typeof data?.error === "string" ? data.error : "Study AI settings are unavailable.");
  }
  return data.connected as boolean;
}

export function GeminiCredentialForm() {
  const input = useRef<HTMLInputElement>(null);
  const [connected, setConnected] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [adultConfirmed, setAdultConfirmed] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch(endpoint, { cache: "no-store", signal: controller.signal }).then(readStatus).then(setConnected)
      .catch(() => { if (!controller.signal.aborted) setError("Study AI settings are unavailable. Refresh to try again."); });
    return () => controller.abort();
  }, []);

  async function changeKey(method: "PUT" | "DELETE") {
    const key = input.current?.value.trim();
    if (input.current) input.current.value = "";
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const init: RequestInit = { method, cache: "no-store" };
      if (method === "PUT") {
        init.headers = { "Content-Type": "application/json" };
        init.body = JSON.stringify({ key, adultConfirmed });
      }
      setConnected(await readStatus(await fetch(endpoint, init)));
      setMessage(method === "PUT" ? "Key saved. Google checks it when you generate a paper." : "Key removed from Paper Shapers. You can revoke it in Google AI Studio.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update your Gemini key.");
    } finally {
      setBusy(false);
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void changeKey("PUT");
  }

  return <>
    {connected !== null && <>
      <p>{connected ? "A Gemini key is saved." : "You haven’t saved a Gemini key."}</p>
      <form method="post" onSubmit={save} className="study-credential-form">
        <label htmlFor="gemini-key">{connected ? "Replacement Gemini API key" : "Gemini API key"}</label>
        <input id="gemini-key" type="password" autoComplete="off" spellCheck={false} required minLength={20} maxLength={256} pattern="[A-Za-z0-9_\-]{20,256}" ref={input} disabled={busy} />
        <label className="study-credential-confirm"><input type="checkbox" required checked={adultConfirmed} onChange={(event) => setAdultConfirmed(event.target.checked)} disabled={busy} /> <span>I confirm I am 18 or older and have reviewed Google’s Gemini API terms.</span></label>
        <div>
          <button className="button button--accent" disabled={busy} type="submit">{connected ? "Replace key" : "Save key"}</button>
          {connected && <button className="button" disabled={busy} type="button" onClick={() => void changeKey("DELETE")}>Remove key</button>}
        </div>
      </form>
    </>}
    {connected === null && !error && <p role="status">Loading key status…</p>}
    {message && <p role="status">{message}</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
  </>;
}
