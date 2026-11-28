import { after } from "next/server";
import { readSessionToken, userFromRequest } from "../../../../lib/auth";
import { backendFetch } from "../../../../lib/backend";
import { isStudyPreparationTime } from "../../../papershapers/study-preparation";
import type { CurriculumCatalog } from "../../../papershapers/study-catalog";

let prepareAgainAt = 0;

export async function GET(request: Request) {
  if (new URL(request.url).searchParams.get("prepare") === "1" && readSessionToken(request) && isStudyPreparationTime() && Date.now() >= prepareAgainAt) {
    after(async () => {
      try {
        if (!await userFromRequest(request) || Date.now() < prepareAgainAt || !isStudyPreparationTime()) return;
        prepareAgainAt = Date.now() + 5 * 60_000;
        await backendFetch("/live", { cache: "no-store", signal: AbortSignal.timeout(12_000) });
      } catch { /* The actual catalogue and paper requests have their own recovery. */ }
    });
  }
  try {
    // This endpoint contains only public curriculum metadata, never account data.
    const { classes } = await backendFetch<CurriculumCatalog>("/v1/study/catalog", { cache: "force-cache", next: { revalidate: 3600 }, signal: AbortSignal.timeout(25_000) });
    if (!Array.isArray(classes) || !classes.length) throw new Error("No chapter catalogue");
    return Response.json({ classes, source: "Study chapter catalogue" }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Class and chapter choices are temporarily unavailable. Please try again." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

