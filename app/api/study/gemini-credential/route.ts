import { userFromRequest } from "../../../../lib/auth";
import { backendFetch, BackendResponseError } from "../../../../lib/backend";
import { tracedRoute } from "../../../../lib/observability";
import { withinRequestLimit } from "../../../../lib/request-limit";
import { BodyTooLargeError, readBoundedText, rejectCrossOrigin } from "../../../../lib/request-safety";

function reply(data: { connected: boolean } | { error: string }, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

async function handle(request: Request) {
  if (process.env.STUDY_PERSONAL_GEMINI_ENABLED !== "true") return reply({ error: "Personal Gemini keys are unavailable." }, 404);
  const origin = URL.parse(process.env.BACKEND_ORIGIN || "http://127.0.0.1:8000");
  const loopback = origin?.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname);
  if (!origin || origin.username || origin.password || (origin.protocol !== "https:" && !loopback) || !process.env.BACKEND_SHARED_SECRET) {
    return reply({ error: "Credential storage is unavailable." }, 503);
  }
  if (request.method !== "GET") {
    const rejected = rejectCrossOrigin(request);
    if (rejected) return reply({ error: "Use the form on this website." }, 403);
  }
  const user = await userFromRequest(request);
  if (!user) return reply({ error: "Sign in to manage your Gemini key." }, 401);
  if (request.method !== "GET" && !await withinRequestLimit("study-gemini-settings", user.id, 8, 600, true)) {
    return reply({ error: "Too many key changes. Try again in a few minutes." }, 429);
  }
  let body: string | undefined;
  if (request.method === "PUT") {
    let key: unknown;
    let adultConfirmed: unknown;
    try {
      const payload = JSON.parse(await readBoundedText(request, 512));
      key = payload?.key;
      adultConfirmed = payload?.adultConfirmed;
    } catch (error) {
      if (error instanceof BodyTooLargeError) return reply({ error: "The key request is too large." }, 413);
    }
    if (adultConfirmed !== true) return reply({ error: "Confirm that you are 18 or older to save a key." }, 422);
    if (typeof key !== "string" || !/^[A-Za-z0-9_-]{20,256}$/.test(key)) return reply({ error: "Enter a valid Gemini API key." }, 422);
    body = JSON.stringify({ key });
  }
  try {
    const status = await backendFetch<{ connected: boolean }>(`/v1/study/gemini-credential?${new URLSearchParams({ user_id: user.id })}`,
      { method: request.method, body, redirect: "error", cache: "no-store", signal: AbortSignal.timeout(10_000) });
    if (typeof status.connected !== "boolean") return reply({ error: "Credential storage is unavailable." }, 503);
    return reply({ connected: status.connected });
  } catch (error) {
    if (error instanceof BackendResponseError && error.status === 404) return reply({ error: "Personal Gemini keys are unavailable." }, 404);
    return reply({ error: "Credential storage is unavailable. Try again shortly." }, 503);
  }
}

export const GET = tracedRoute("study.gemini-settings", handle);
export const PUT = tracedRoute("study.gemini-settings", handle);
export const DELETE = tracedRoute("study.gemini-settings", handle);
