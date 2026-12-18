import { redirect } from "next/navigation";
import { getCurrentUser } from "../../../../lib/auth";
import { TestPlanner } from "../../test-planner";

import { SiteHeader } from "../../../components/SiteChrome";

export default async function NewTestPage({ searchParams }: { searchParams: Promise<{ grade?: string; mode?: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    const { grade, mode } = await searchParams;
    const target = "/papershapers/tests/new" + (mode === "board-mock" && (grade === "10" || grade === "12") ? `?grade=${grade}&mode=board-mock` : "");
    redirect(`/auth?next=${encodeURIComponent(target)}&mode=login`);
  }
  return <>
    <SiteHeader portal="study" user={user} />
    <div className="page-shell study-plan-note"><p>Choose your class and subject, then select chapters and a paper length. After you submit, open the status page to follow your paper. <a className="text-link" href="/papershapers/how-it-works">Need help? →</a></p></div>
    <TestPlanner personalGeminiAvailable={process.env.STUDY_PERSONAL_GEMINI_ENABLED === "true"} />
  </>;
}

import "../../paper-generation.css";
