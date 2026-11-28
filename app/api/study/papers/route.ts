import { tracedRoute } from "../../../../lib/observability";
import { userFromRequest } from "../../../../lib/auth";
import { backendFetch, BackendUnavailableError } from "../../../../lib/backend";

async function handleGET(request: Request) {
  const user = await userFromRequest(request);
  if (!user) return Response.json({ error: "Sign in is required to view your papers." }, { status: 401 });
  const url = new URL(request.url);
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit")) || 20, 1), 50);
  const offset = Math.max(Number(url.searchParams.get("offset")) || 0, 0);
  const jobs = url.searchParams.get("jobs") === "1" ? "&include_jobs=true" : "";
  try {
    const result = await backendFetch<{ items: unknown[]; has_more: boolean }>(`/v1/study/papers?user_id=${encodeURIComponent(user.id)}&limit=${limit}&offset=${offset}${jobs}`, { signal: AbortSignal.timeout(15_000) });
    return Response.json(result);
  } catch (error) {
    return Response.json({ error: error instanceof BackendUnavailableError ? "Your papers are taking a moment to load. Try again shortly." : "Could not load your papers. Please try again." }, { status: 503 });
  }
}

export const GET = tracedRoute("study.history", handleGET);
