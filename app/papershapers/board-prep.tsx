import Link from "next/link";
import { OfficialStudyLinks } from "./official-study-links";
import "./paper-generation.css";

export function BoardPrep() {
  return <section className="page-shell board-prep" id="board-prep">
    <div className="board-prep__intro">
      <p className="kicker">CBSE board preparation</p>
      <h2>Practise for Class 10 or Class 12.</h2>
      <p>Start with a full-syllabus Maths board mock, or choose chapters for a shorter revision session. The board mock has 38 questions, 80 marks and three hours of writing time.</p>
      <div className="hero-actions">
        <Link className="button button--dark" href="/papershapers/tests/new?grade=10&mode=board-mock">Class 10 Maths Standard</Link>
        <Link className="button button--dark" href="/papershapers/tests/new?grade=12&mode=board-mock">Class 12 Maths</Link>
        <Link className="text-link" href="/papershapers/study-guide#paper-faq">Paper questions and answers →</Link>
      </div>
      <p>Try three questions before signing in. <Link className="text-link" href="/papershapers/board-practice/class-10">Class 10 starter</Link>{" · "}<Link className="text-link" href="/papershapers/board-practice/class-12">Class 12 starter</Link></p>
    </div>
    <ol className="board-prep__steps">
      <li><h3>Choose your paper.</h3><p>Sign in and pick Board mock draft for the full Maths syllabus, or Chapter practice to revise selected material.</p></li>
      <li><h3>Send one request.</h3><p>Writing and checking may take several minutes. You’ll get a status page and can return to it from your study desk.</p></li>
      <li><h3>Open it when ready.</h3><p>Attempt the paper online or print it. Check unfamiliar answers with your teacher.</p></li>
    </ol>
  </section>;
}

export function BoardPaperFaq() {
  return <section className="study-information__section page-shell" id="paper-faq">
    <h2>Frequently asked questions</h2>
    <div className="faq-list">
      <details><summary>Which subjects have a full-syllabus board mock?</summary><p>CBSE Class 10 Mathematics Standard and Class 12 Mathematics (041). For other available subjects, select Chapter practice and choose your chapters.</p></details>
      <details><summary>What is the difference between a full paper and a board mock?</summary><p>A full chapter-practice paper is 80 marks on the chapters you choose. A Maths board mock covers the full syllabus and follows a 38-question practice format. Treat both as generated practice material and check answers with your teacher.</p></details>
      <details><summary>What if my paper is still queued or the page stops updating?</summary><p>Open its status from <Link href="/papershapers/dashboard">your study desk</Link>. Keep one full paper in progress at a time. If the service went idle, opening its status gives it a chance to wake up and resume. If generation ends with an error, the status page tells you whether to try again later.</p></details>
      <details><summary>Where can I find the official study material?</summary><p><OfficialStudyLinks />. Use the textbooks to revise the chapters and the syllabus to confirm which topics are examined.</p></details>
      <details><summary>Do I need to pay or enter an API key?</summary><p>Sign in to start free practice. New papers can take longer when demand is high. You can attempt a ready paper online or use Print / save as PDF.</p></details>
    </div>
  </section>;
}
