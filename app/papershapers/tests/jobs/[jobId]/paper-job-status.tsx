"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { generationResponse } from "../../../generation-response";
import { OfficialStudyLinks } from "../../../official-study-links";

type Job = {
  status: "queued" | "generating" | "failed" | "ready";
  paper_id?: string;
  error?: string;
  progress?: { stage: string; completed_questions: number; total_questions: number };
};

const stageTitles: Record<string, string> = { writing: "Writing questions", repairing: "Refining questions", checking: "Checking answers and marks", assembling: "Assembling your paper" };

export function PaperJobStatus({ jobId }: { jobId: string }) {
  const [job, setJob] = useState<Job>();
  const [notice, setNotice] = useState("");
  const [paused, setPaused] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const expires = Date.now() + 30 * 60_000;
    let timer: ReturnType<typeof setTimeout>;
    let active = false;
    let settled = false;
    let failures = 0;

    async function check() {
      if (document.hidden || active || settled || controller.signal.aborted) return;
      if (Date.now() >= expires) {
        settled = true;
        setPaused(true);
        setNotice("Automatic checks have paused. You can check again whenever you’re ready.");
        return;
      }
      active = true;
      let delay = 15_000;
      try {
        const response = await fetch(`/api/study/generate/${jobId}`, { cache: "no-store", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(20_000)]) });
        if ([401, 404].includes(response.status)) {
          settled = true;
          setNotice(response.status === 401 ? "Sign in again to check this paper." : "This paper request could not be found in your account.");
          return;
        }
        const { job: next } = await generationResponse<{ job: Job }>(response);
        if (controller.signal.aborted) return;
        setJob(next);
        setNotice("");
        failures = 0;
        settled = next.status === "ready" || next.status === "failed";
        delay = next.status === "generating" ? 10_000 : 15_000;
      } catch {
        if (controller.signal.aborted) return;
        setNotice("The paper service is taking a moment to respond. We’ll check again automatically.");
        delay = Math.min(45_000, 5000 * 2 ** Math.min(++failures, 4));
      } finally {
        active = false;
        if (!settled && !controller.signal.aborted && !document.hidden) timer = setTimeout(check, delay);
      }
    }

    function onVisibility() {
      clearTimeout(timer);
      if (!document.hidden) void check();
    }
    document.addEventListener("visibilitychange", onVisibility);
    void check();
    return () => {
      controller.abort();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [jobId, refresh]);

  const progress = job?.status === "generating" ? job.progress : undefined;
  const title = job?.status === "ready" ? "Your paper is ready" : job?.status === "failed" ? "This paper could not finish" : job?.status === "queued" ? "Queued for generation" : job?.status === "generating" ? stageTitles[progress?.stage ?? ""] ?? "Preparing your paper" : "Checking your request";
  return <>
    <section className="generation-status" aria-live="polite">
      <h2>{title}</h2>
      {progress && <><progress value={progress.completed_questions} max={progress.total_questions} aria-label="Paper generation progress" /><p>{progress.completed_questions} of {progress.total_questions} questions {progress.stage === "checking" ? "checked" : "prepared"}.</p></>}
      {notice && <p>{notice}</p>}
      {job?.status === "failed" && <p>{job.error || "You can try again from the paper planner."}</p>}
    </section>
    {job?.status === "ready" && job.paper_id ? <Link className="button button--accent" href={`/papershapers/papers/${job.paper_id}`}>Open my paper</Link>
      : job?.status === "failed" ? <><Link className="button" href="/papershapers/tests/new">Open the paper planner</Link><p>Keep revising with <OfficialStudyLinks /> · Free Maths revision papers: <Link href="/papershapers/board-practice/class-10/revision">Class 10</Link> or <Link href="/papershapers/board-practice/class-12/revision">Class 12</Link>.</p></>
      : <p>You can close this page and return from your study desk. If preparation has paused, checking your status gives it a chance to resume.</p>}
    {paused && <button className="button" type="button" onClick={() => { setPaused(false); setNotice(""); setRefresh((value) => value + 1); }}>Check again</button>}
  </>;
}
