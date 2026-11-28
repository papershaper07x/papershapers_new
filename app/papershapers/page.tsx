import { canonicalUrl, organizationId, pageMetadata } from "../../lib/seo";
import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "../components/SiteChrome";
import { StudyBuilder } from "./study-builder";
import { StudySupport } from "./study-support";
import { StudyPlans } from "./study-plans";
import { getCurrentUser } from "../../lib/auth";
import { StartHere } from "../components/StartHere";
import { BoardPrep } from "./board-prep";
import { OfficialStudyLinks } from "./official-study-links";

export const metadata: Metadata = pageMetadata('/papershapers', 'CBSE practice papers for Classes 1–12 and teacher Live Rooms', 'Create chapter-based CBSE practice papers, attempt them online, and review formative feedback. Teachers can host Live Rooms for their class.');

export default async function StudyLab() {
  const user = await getCurrentUser();
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Paper Shapers AI Study Lab",
    "@id": `${canonicalUrl("/papershapers")}#application`,
    url: canonicalUrl("/papershapers"),
    publisher: { "@id": organizationId },
    applicationCategory: "EducationalApplication",
    operatingSystem: "Web",
    description: "An independent practice site for CBSE students with chapter practice, Maths board mocks, and online attempts.",
    audience: { "@type": "EducationalAudience", educationalRole: "student" },
  };

  return (
    <main className="portal-page study-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      <SiteHeader portal="study" user={user} />

      <section className="portal-hero page-shell">
        <div>
          <p className="kicker" style={{ color: "var(--yellow, #efbd55)" }}><span>01</span> STUDY LAB · CBSE 1–12</p>
          <h1>Practise your chapters.<br /><em>Understand your mistakes.</em></h1>
          <p className="hero-lede">
            Choose your class, subject, and chapters. Create a focused practice paper, attempt it online, and review question-level feedback. Teachers can bring a group into a Live Room.
          </p>
          <div className="hero-actions">
            <a
              className="button button--dark"
              href={user ? "/papershapers/dashboard" : "/auth?next=%2Fpapershapers%2Fdashboard"}
              style={{ fontWeight: 800 }}
            >
              {user ? "Open your study desk" : "Start practising"} →
            </a>
            <a className="text-link" href="#board-prep">Class 10 or 12 board prep ↓</a>
            <a className="text-link" href="#builder">Choose your chapters ↓</a>
            <a className="text-link" href="#plans">Free & Study Plus →</a>
          </div>
        </div>

        <div className="study-sheet" aria-label="Sample mathematics question paper">
          <div className="sheet-meta">
            <span>ILLUSTRATIVE PRACTICE QUESTIONS</span>
            <span>CLASS 10 · MATHEMATICS</span>
          </div>
          <h2>Quadratic Equations</h2>
          <p>Targeted Chapter Prep · Class 10</p>
          <div className="sheet-question">
            <b>01</b>
            <span>Find the roots of x² − 7x + 12 = 0 using factorization.</span>
            <i>3 marks</i>
          </div>
          <div className="sheet-question">
            <b>02</b>
            <span>If α and β are the roots of 2x² + 5x − 3, calculate the value of α + β.</span>
            <i>2 marks</i>
          </div>
          <div className="sheet-scribble">Formative feedback after submission →</div>
        </div>
      </section>

      <BoardPrep />
      <StudyBuilder authenticated={Boolean(user)} userName={user?.name} />
      <StartHere variant="study" />
      <StudyPlans />

      <section className="study-explainer page-shell" id="how-it-works">
        <div className="section-heading">
          <p className="kicker">Your practice loop</p>
          <h2>Practise, review, repeat.</h2>
          <p>
            Use a focused paper to identify questions that need another explanation, then review the answer outlines with your teacher.
          </p>
        </div>
        <ol className="study-explainer__steps">
          <li>
            <span>01</span>
            <h3>Choose your assigned chapters.</h3>
            <p>Pick your class, stream, subject, and the exact chapters you are learning right now. Confirm the chapter selection against your school’s current syllabus.</p>
          </li>
          <li>
            <span>02</span>
            <h3>Choose your paper length.</h3>
            <p>Choose a 40-mark paper with 90 minutes of practice time or an 80-mark paper with 180 minutes. These are practice formats, not official timings for every subject.</p>
          </li>
          <li>
            <span>03</span>
            <h3>Attempt at your own desk.</h3>
            <p>Attempt in a distraction-free view with interactive MCQ tap-to-select, live timers, and background autosave.</p>
          </li>
          <li>
            <span>04</span>
            <h3>Review formative feedback.</h3>
            <p>Read the feedback beside each response and answer outline. AI feedback may be incorrect; use teacher judgement when reviewing it.</p>
          </li>
        </ol>
      </section>

      <section className="curriculum-highlight page-shell">
        <div className="curriculum-highlight__inner">
          <span className="curriculum-highlight__badge">Textbooks and exam syllabus</span>
          <h2>Choose the chapters you’re studying.</h2>
          <p>
            Start with a subject and the chapters your school has covered. Use NCERT textbooks to revise the material and the official CBSE syllabus to check what is examined. Paper Shapers creates independent practice questions.
          </p>
          <p><OfficialStudyLinks /></p>
          <div className="curriculum-highlight__grid">
            <div className="curriculum-highlight__card">
              <strong>Class 1–12</strong>
              <span>Planner coverage</span>
            </div>
            <div className="curriculum-highlight__card">
              <strong>Chapter-led</strong>
              <span>Paper briefs</span>
            </div>
            <div className="curriculum-highlight__card">
              <strong>Formative</strong>
              <span>Review, not ranking</span>
            </div>
          </div>
        </div>
      </section>

      <section className="study-audiences page-shell" id="teachers">
        <div className="section-heading">
          <p className="kicker">A calmer practice loop</p>
          <h2>Useful for learners, clear for teachers.</h2>
          <p>Paper Shapers supports focused preparation and educator-led review without treating an AI estimate as a final result.</p>
        </div>
        <div className="study-audiences__grid">
          <article>
            <span>FOR STUDENTS</span>
            <h3>Practise one chapter set at a time.</h3>
            <p>Build focused practice papers, attempt them in a quieter test view, and keep the questions, answers, and formative review together.</p>
          </article>
          <article>
            <span>FOR TEACHERS</span>
            <h3>Small live practice rooms.</h3>
            <p>Create a room from a paper, watch submissions arrive, and use question-level formative feedback as an input to your own review.</p>
          </article>
          <article>
            <span>FOR COACHING CREWS</span>
            <h3>A simple common starting point.</h3>
            <p>Shape chapter-led practice sets for a group and review which questions need another explanation. Results are not official assessment data.</p>
          </article>
        </div>
      </section>

      <StudySupport authenticated={Boolean(user)} contactEmail={process.env.STUDY_CONTACT_EMAIL || "hello@papershapers.in"} />

      <section className="study-disclaimer page-shell">
        <strong>CBSE Practice Disclaimer:</strong> Paper Shapers is an independent learning platform. All mock question papers, timed live room sessions, and automated assessments are formative revision aids designed to reinforce chapter concepts and help educators review student learning. They do not constitute official CBSE examination papers, certified answer keys, or accredited grade transcripts.
      </section>

      <SiteFooter portal="study" />
    </main>
  );
}
