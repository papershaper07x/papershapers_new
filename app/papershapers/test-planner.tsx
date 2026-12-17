"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CurriculumCatalog, CurriculumClass, CurriculumSubject } from "./study-catalog";
import { StudyIcon } from "./study-icon";
import { generationResponse } from "./generation-response";
import { OfficialStudyLinks } from "./official-study-links";

export function TestPlanner({ personalGeminiAvailable = false }: { personalGeminiAvailable?: boolean }) {
  const router = useRouter();
  const [catalog, setCatalog] = useState<CurriculumCatalog | null>(null);
  const [catalogError, setCatalogError] = useState("");
  const [catalogAttempt, setCatalogAttempt] = useState(0);
  const [grade, setGrade] = useState<string | null>(null);
  const currentClass = useMemo(() => catalog?.classes.find((item) => item.grade === grade) ?? null, [catalog, grade]);
  const [subjectName, setSubjectName] = useState("");
  const subject = useMemo(() => currentClass?.subjects.find((item) => item.subject === subjectName) ?? null, [currentClass, subjectName]);
  const [chapters, setChapters] = useState<string[]>([]);
  const [focus, setFocus] = useState("Exam practice");
  const [paperSize, setPaperSize] = useState<"half" | "full">("half");
  const [mode, setMode] = useState<"practice" | "board-mock">("practice");
  const [personalGemini, setPersonalGemini] = useState(false);
  const boardAvailable = subject?.board === "CBSE" && (grade === "10" || grade === "12") && /^(mathematics|maths|mathematics standard)$/i.test(subjectName);
  const boardMode = mode === "board-mock" && boardAvailable;
  const [saving, setSaving] = useState(false);
  const submitting = useRef(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams(window.location.search);
    async function load() {
      let result: CurriculumCatalog | undefined;
      const started = Date.now();
      for (const offset of [0, 6_000, 25_000, 60_000]) {
        const wait = started + offset - Date.now();
        if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
        if (controller.signal.aborted) return;
        const remaining = started + 75_000 - Date.now();
        if (remaining <= 0) break;
        try {
          const response = await fetch("/api/study/catalog?prepare=1", { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(Math.min(28_000, remaining))]) });
          result = await generationResponse<CurriculumCatalog>(response);
          break;
        } catch {
          if (controller.signal.aborted) return;
        }
      }
      if (controller.signal.aborted) return;
      if (!result) throw new Error("Chapters unavailable");
      const first = result.classes?.find((item) => item.grade === query.get("grade")) ?? result.classes?.find((item) => item.grade === "10") ?? result.classes?.[0];
      if (!first) throw new Error("No classes available");
      const maths = query.get("mode") === "board-mock" && ["10", "12"].includes(first.grade) && first.subjects.find((item) => item.board === "CBSE" && /^(mathematics|maths|mathematics standard)$/i.test(item.subject));
      const initialSubject = maths || first.subjects.find((item) => item.subject === query.get("subject")) || first.subjects[0];
      if (!initialSubject) throw new Error("No subjects are available for this class.");
      setCatalog(result); setGrade(first.grade); setSubjectName(initialSubject.subject); setChapters(initialSubject.chapters.slice(0, 2));
      if (maths) setMode("board-mock");
    }
    void load().catch(() => {
      if (!controller.signal.aborted) setCatalogError("Class and chapter choices are taking longer than expected. Try again, or open the official textbooks and syllabus below while you wait.");
    });
    return () => controller.abort();
  }, [catalogAttempt]);
  function chooseClass(next: CurriculumClass) { setGrade(next.grade); setSubjectName(next.subjects[0]?.subject ?? ""); setChapters(next.subjects[0]?.chapters.slice(0, 2) ?? []); }
  function chooseSubject(next: CurriculumSubject) { setSubjectName(next.subject); setChapters(next.chapters.slice(0, 2)); }
  function toggleChapter(chapter: string) { setChapters((current) => current.includes(chapter) ? current.filter((item) => item !== chapter) : current.length < 12 ? [...current, chapter] : current); }
  async function createTest() {
    if (submitting.current) return;
    if (!currentClass || !subject || (!boardMode && !chapters.length)) { setError("Select a class, subject, and at least one chapter."); return; }
    submitting.current = true;
    setSaving(true); setError("");
    try {
      const response = await fetch("/api/study/generate", { method: "POST", signal: AbortSignal.timeout(65_000), headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode: boardMode ? "board-mock" : "practice", academicSession: "2026-27", paperSize: boardMode ? "full" : paperSize, board: subject.board, grade: currentClass.grade, subject: subject.subject, chapters: boardMode ? [] : chapters, focus, personalGemini: personalGeminiAvailable && personalGemini }) });
      const result = await generationResponse<{ job?: { id: string }; paper?: { id: string } }>(response);
      // Accept the previous response while frontend/backend deployments overlap.
      if (result.paper?.id) { router.push(`/papershapers/papers/${result.paper.id}`); return; }
      if (!result.job?.id) throw new Error("Could not start this paper. Please try again.");
      router.push(`/papershapers/tests/jobs/${encodeURIComponent(result.job.id)}`);
    } catch (reason) {
      submitting.current = false;
      setSaving(false);
      setError(reason instanceof Error && !(reason instanceof DOMException) && !(reason instanceof TypeError) ? reason.message : "The service didn’t confirm your request. Check your study desk before trying again.");
    }
  }

  if (catalogError) return <main className="study-route page-shell planner-state"><h1>We couldn’t load the chapters.</h1><p className="form-error" role="alert">{catalogError}</p><p><OfficialStudyLinks /> · Free Maths revision papers: <Link href="/papershapers/board-practice/class-10/revision">Class 10</Link> or <Link href="/papershapers/board-practice/class-12/revision">Class 12</Link></p><button className="button" onClick={() => { setCatalogError(""); setCatalogAttempt((value) => value + 1); }}>Try again</button></main>;
  if (!catalog || !currentClass || !subject) return <main className="study-route page-shell planner-state" aria-busy="true"><p className="route-loading" role="status">Getting your classes and chapters ready. The first visit after a quiet period can take about a minute.</p><div className="planner-skeleton" aria-hidden="true"><i /><i /><i /></div></main>;
  return <main className="study-route">
    <div className="study-route__bar page-shell"><Link href="/papershapers/dashboard"><StudyIcon name="back" /> Study desk</Link><span>Create a practice paper</span></div>
    <section className="test-planner page-shell">
      <div className="test-planner__intro">
        <p className="kicker">Your next practice session</p>
        <h1>A paper for<br /><em>what you’re learning.</em></h1>
        <p>Pick your chapters and how you want to practise. You can answer online or print the paper.</p>
        <div className="planner-preview"><StudyIcon name="paper" /><div><strong>{currentClass.class_label} · {subject.subject}</strong><p>{boardMode ? "Full syllabus · 38 questions" : `${chapters.length} of ${subject.chapters.length} chapters selected`}</p><span><StudyIcon name="clock" /> {boardMode || paperSize === "full" ? "3 hours · 80 marks" : "90 minutes · 40 marks"}</span></div></div>
        {boardAvailable && <fieldset className="exam-choice" disabled={saving}><legend>Paper mode</legend><button type="button" aria-pressed={!boardMode} onClick={() => setMode("practice")}>Chapter practice</button><button type="button" aria-pressed={boardMode} onClick={() => setMode("board-mock")}>Board mock draft</button></fieldset>}
        {boardMode && <p><Link href={`/papershapers/board-practice/class-${currentClass.grade}/revision`}>Open the free 80-mark Maths revision paper now</Link></p>}
        <p className="planner-format-note">{boardMode ? "CBSE 2026–27 · Code 041 · 38 questions · 80 marks · 3 hours. Uses the full syllabus. Generated in small batches; educator review is pending." : "Board-style chapter practice with Sections A–E. The 40/80-mark format is adapted, not an official subject blueprint. A full paper uses the same selected chapters."}</p>
        <details className="planner-source"><summary>Textbooks and exam syllabus</summary><p>Check the chapters your school assigned. Use NCERT for textbook material and CBSE for exam coverage.</p><p><OfficialStudyLinks /> · Free Maths revision papers: <Link href="/papershapers/board-practice/class-10/revision">Class 10</Link> or <Link href="/papershapers/board-practice/class-12/revision">Class 12</Link></p></details>
      </div>
      <form className="test-planner__controls" aria-busy={saving} onSubmit={(event) => { event.preventDefault(); void createTest(); }}>
        <fieldset disabled={saving}><legend><span>01</span> Class</legend><div className="planner-choice-row">{catalog.classes.map((item) => <button key={item.grade} aria-pressed={currentClass.grade === item.grade} className={currentClass.grade === item.grade ? "is-active" : ""} type="button" onClick={() => chooseClass(item)}>{item.class_label}</button>)}</div></fieldset>
        <fieldset disabled={saving}><legend><span>02</span> Subject</legend><div className="subject-list">{currentClass.subjects.map((item) => <button key={item.subject} aria-pressed={subject.subject === item.subject} className={subject.subject === item.subject ? "is-active" : ""} type="button" onClick={() => chooseSubject(item)}><strong>{item.subject}</strong><span>{item.chapters.length} chapters</span></button>)}</div></fieldset>
        {!boardMode && <fieldset disabled={saving}><legend><span>03</span> Chapters</legend><p className="planner-help" id="chapter-help">Choose up to 12. {chapters.length === 12 ? "Limit reached. Uncheck one to choose another." : "Start with what you’ve covered in class."}</p><div className="chapter-list" aria-describedby="chapter-help">{subject.chapters.map((chapter) => <label className={chapters.includes(chapter) ? "is-selected" : ""} key={chapter}><input type="checkbox" checked={chapters.includes(chapter)} disabled={!chapters.includes(chapter) && chapters.length >= 12} onChange={() => toggleChapter(chapter)} /><span>{chapter}</span></label>)}</div></fieldset>}
        {!boardMode && <fieldset disabled={saving}><legend><span>04</span> Practice goal</legend><div className="subject-list planner-goals">{[["Quick check", "Revisit the basics"], ["Exam practice", "Work through a mix of questions"], ["Weak spots", "Spend time on harder concepts"]].map(([value, description]) => <button key={value} className={focus === value ? "is-active" : ""} aria-pressed={focus === value} type="button" onClick={() => setFocus(value)}><strong>{value}</strong><span>{description}</span></button>)}</div></fieldset>}
        {!boardMode && <fieldset disabled={saving}><legend><span>05</span> Paper length</legend><div className="subject-list">{(["half", "full"] as const).map((size) => <button key={size} className={paperSize === size ? "is-active" : ""} aria-pressed={paperSize === size} type="button" onClick={() => setPaperSize(size)}><strong>{size === "half" ? "Half paper" : "Full paper"}</strong><span>{size === "half" ? "40 marks · 90 minutes" : "80 marks · 3 hours"}</span></button>)}</div></fieldset>}
        {personalGeminiAvailable && <fieldset className="study-personal-gemini" disabled={saving}>
          <legend>AI provider</legend>
          <label><input type="checkbox" checked={personalGemini} onChange={(event) => setPersonalGemini(event.target.checked)} /> Use my Gemini key for this paper</label>
          <Link className="text-link" href="/papershapers/tests/ai-settings">Manage my Gemini key</Link>
        </fieldset>}
        <div className="test-planner__summary"><span>{currentClass.class_label} · {subject.subject}</span><strong>{boardMode ? "Full syllabus · 80 marks · 3 hours" : `${chapters.length} chapter${chapters.length === 1 ? "" : "s"} · ${focus}`}</strong><button className="button button--accent" type="submit" disabled={saving || (!boardMode && !chapters.length)}>{saving ? "Sending your request…" : boardMode ? "Create board mock" : "Create practice paper"}<StudyIcon name="arrow" /></button>{!boardMode && !chapters.length && <p className="planner-help">Choose at least one chapter to continue.</p>}{saving && <p className="planner-progress" role="status">The service may take a moment to wake up. You’ll get a status page once it accepts your request.</p>}{error && <><p className="form-error" role="alert">{error}</p><Link href="/papershapers/dashboard">Check my study desk →</Link></>}</div>
      </form>
    </section>
  </main>;
}

