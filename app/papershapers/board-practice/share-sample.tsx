"use client";

import { useState } from "react";

export function ShareSample({ url, title }: { url: string; title: string }) {
  const [message, setMessage] = useState("");
  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ url, title });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Practice link copied.");
    } catch {
      setMessage("You can copy this page’s address from your browser.");
    }
  }
  return <div><button className="button" type="button" onClick={share}>Share this practice</button>{message && <p role="status">{message}</p>}</div>;
}
