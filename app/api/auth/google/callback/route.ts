import { createSessionRecord, createUser, findUserByEmail, findUserByOAuthIdentity, linkOAuthIdentity } from "../../../../../db/service";
import { hashPassword, randomToken, sessionCookie, sha256 } from "../../../../../lib/auth";
import { GOOGLE_OAUTH_STATE_COOKIE, googleOAuthConfig, googleOAuthStateCookie, googleProfileFromCode, matchesOAuthState, readCookie } from "../../../../../lib/google-oauth";
import { safeAuthDestination } from "../../../../../lib/auth-redirects";
import { currentRequestId, tracedRoute } from "../../../../../lib/observability";

function redirect(location: string, cookies: string[] = []) {
  const headers = new Headers({ Location: location, "Referrer-Policy": "no-referrer", "Cache-Control": "no-store" });
  for (const cookie of cookies) headers.append("Set-Cookie", cookie);
  return new Response(null, { status: 302, headers });
}

function redirectToAuth(request: Request, reason: "cancelled" | "unavailable", next?: string, reference?: string) {
  const auth = new URL("/auth", request.url);
  auth.searchParams.set("mode", "login");
  auth.searchParams.set("google", reason);
  if (next) auth.searchParams.set("next", next);
  if (reference) auth.searchParams.set("ref", reference);
  return redirect(auth.toString(), [googleOAuthStateCookie("", request.url, new Date(0))]);
}

function callbackDestination(encoded: string | undefined) {
  try {
    return safeAuthDestination(decodeURIComponent(encoded ?? ""));
  } catch {
    return safeAuthDestination(undefined);
  }
}

const diagnosticCodes = new Set(["42501", "42P01", "23505", "28P01", "3D000", "ENOTFOUND", "EAI_AGAIN", "CONNECT_TIMEOUT", "ETIMEDOUT", "ECONNREFUSED", "CONNECTION_CLOSED", "57014"]);

export const GET = tracedRoute("auth.google-callback", async (request) => {
  const url = new URL(request.url);
  const config = googleOAuthConfig(request.url);
  const [state, encodedNext] = (url.searchParams.get("state") ?? "").split(".", 2);
  if (!matchesOAuthState(readCookie(request, GOOGLE_OAUTH_STATE_COOKIE), state)) return redirectToAuth(request, "cancelled");
  const next = callbackDestination(encodedNext);
  if (url.searchParams.get("error")) return redirectToAuth(request, "cancelled", next);
  const code = url.searchParams.get("code");
  if (!config || !code) return redirectToAuth(request, "unavailable", next);

  const profile = await googleProfileFromCode(config, code).catch(() => null);
  if (!profile) return redirectToAuth(request, "unavailable", next);

  let stage = "identity-lookup";
  try {
    let user = await findUserByOAuthIdentity("google", profile.subject);
    if (!user) {
      stage = "account-link";
      const existing = await findUserByEmail(profile.email);
      let accountId = existing?.id;
      if (!accountId) {
        const password = await hashPassword(randomToken());
        const displayName = profile.name || profile.email.split("@")[0].slice(0, 80) || "Paper Shapers learner";
        const created = await createUser({ name: displayName, email: profile.email, passwordHash: password.hash, passwordSalt: password.salt });
        accountId = created.id;
      }
      user = await linkOAuthIdentity({ userId: accountId, provider: "google", providerSubject: profile.subject, email: profile.email });
      if (!user || user.id !== accountId) return redirectToAuth(request, "unavailable", next);
    }

    stage = "session-create";
    const token = randomToken();
    const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await createSessionRecord(user.id, await sha256(token), expires.toISOString());
    return redirect(new URL(next, request.url).toString(), [
      sessionCookie(token, request.url, expires),
      googleOAuthStateCookie("", request.url, new Date(0)),
    ]);
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error ? error.code : null;
    const requestId = currentRequestId();
    console.error(JSON.stringify({
      event: "auth.google-callback.failed", requestId, stage,
      code: typeof code === "string" && diagnosticCodes.has(code) ? code : "unknown",
    }));
    return redirectToAuth(request, "unavailable", next, requestId);
  }
});
