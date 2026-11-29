import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthPanel } from "../components/AuthPanel";
import { getCurrentUser } from "../../lib/auth";
import { safeAuthDestination } from "../../lib/auth-redirects";
import { googleOAuthIsConfigured } from "../../lib/google-oauth";

export const metadata: Metadata = { title: "Sign in", description: "Create or open your Paper Shapers workspace.", robots: { index: false, follow: false } };

export default async function AuthPage({ searchParams }: { searchParams: Promise<{ next?: string; mode?: string; google?: string; ref?: string }> }) {
  const params = await searchParams;
  const next = safeAuthDestination(params.next);
  const googleError = params.google === "unavailable"
    ? "Google sign-in couldn’t finish. Try Continue with Google again."
    : params.google === "cancelled" ? "Google sign-in was cancelled or expired. Start again to continue." : undefined;
  const reference = params.google === "unavailable" && typeof params.ref === "string" && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(params.ref) ? params.ref : undefined;
  if (!googleError && await getCurrentUser()) redirect(next);
  return <main className="auth-page">
    <div className="auth-brand"><Link href="/"><span className="brand-mark">P/S</span> Paper Shapers</Link><span>One account · Study and Nearby</span></div>
    <section className="auth-layout">
      <div className="auth-story"><p className="kicker">Your useful internet</p><h1>Keep the things<br />worth coming<br /><em>back to.</em></h1><p>Keep your practice papers, save local finds, and submit neighbourhood notices with one account.</p><div className="auth-benefits"><span>01 · Study history</span><span>02 · Saved local finds</span><span>03 · Notice submissions</span></div></div>
      <AuthPanel next={next} initialMode={params.mode === "login" ? "login" : "signup"} googleEnabled={googleOAuthIsConfigured()} googleError={googleError} reference={reference} />
    </section>
  </main>;
}
