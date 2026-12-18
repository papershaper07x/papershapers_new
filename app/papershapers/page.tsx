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

      <section className="study-welcome page-shell">
        <div className="study-welcome__intro">
          <p className="kicker">Paper Shapers Study · CBSE Classes 1–12</p>
          <h1>A little practice.<br /><em>A lot more confidence.</em></h1>
          <p>Choose what you’re learning, create a paper and take it at your own pace. Your study desk keeps your papers together.</p>
          <a className="button button--dark" href="/papershapers/tests/new">Create a practice paper →</a>
          <a className="study-welcome__help" href="/papershapers/how-it-works">First time here? See how it works →</a>
        </div>
        <div className="study-welcome__paths" aria-label="Choose your study path">
          <a href="/papershapers/tests/new"><span>For any class</span><strong>Practise your chapters</strong><p>Choose a subject and the chapters you want to revise.</p><b>Start chapter practice →</b></a>
          <a href="#board-prep"><span>Class 10 &amp; 12 Maths</span><strong>Get ready for boards</strong><p>Create a full-syllabus mock or open a revision paper.</p><b>Explore board prep →</b></a>
        </div>
      </section>
      <section className="study-next page-shell" aria-labelledby="study-next-title">
        <div><p className="kicker">Getting started</p><h2 id="study-next-title">Your paper in three steps.</h2></div>
        <ol>
          <li><strong>Choose</strong><span>Pick your class, subject, chapters and paper length.</span></li>
          <li><strong>Create</strong><span>Sign in and send your request. Follow its progress on the status page.</span></li>
          <li><strong>Practise</strong><span>Open your paper from your study desk. Attempt it or print it.</span></li>
        </ol>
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
