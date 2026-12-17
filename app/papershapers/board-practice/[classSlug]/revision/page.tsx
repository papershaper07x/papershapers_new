import Link from "next/link";
import { notFound } from "next/navigation";
import { revisionPapers } from "../../revision-papers";

export const dynamicParams = false;
export function generateStaticParams() {
  return [{ classSlug: "class-10" }, { classSlug: "class-12" }];
}

export default async function RevisionPaper({ params }: { params: Promise<{ classSlug: string }> }) {
  const { classSlug } = await params;
  if (classSlug !== "class-10" && classSlug !== "class-12") notFound();
  const grade = classSlug === "class-10" ? "10" : "12";
  const sections = revisionPapers[grade];
  let firstQuestion = 1;
  return <main className="legal-page page-shell">
    <Link className="no-print" href={`/papershapers/board-practice/${classSlug}`}>Back to board preparation</Link>
    <h1>Class {grade} Maths revision paper</h1>
    <p>80 marks · 3 hours · 23 questions</p>
    <p>Attempt every question and show your working. This fixed Paper Shapers revision set uses its own section format. Educator review is pending.</p>
    {sections.map(({ marks, items }) => {
      const start = firstQuestion;
      firstQuestion += items.length;
      return <section key={marks}><h2>{marks}-mark questions</h2>
        <ol start={start}>{items.map(([prompt]) => <li key={prompt}><p>{prompt}</p></li>)}</ol>
      </section>;
    })}
    <details><summary>Check your answers and working</summary>
      <ol>{sections.flatMap(({ items }) => items.map(([prompt, answer]) => <li key={prompt}><p>{answer}</p></li>))}</ol>
    </details>
  </main>;
}
