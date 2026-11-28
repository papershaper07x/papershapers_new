import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteHeader } from "../../components/SiteChrome";
import { SignOutButton } from "../../components/SignOutButton";
import { getStudyRequests } from "../../../db/service";
import { getCurrentUser } from "../../../lib/auth";
import { StudyPaperLibrary } from "../study-paper-library";

export const metadata: Metadata = { title: "My study desk", description: "Practice briefs, progress, and study history." };

export default async function StudyDashboard() {
  const user = await getCurrentUser();
  if (!user) redirect("/auth?next=%2Fpapershapers%2Fdashboard&mode=login");
  const requests = await getStudyRequests(user.id);
  return <main className="study-dashboard dashboard-page">
    <SiteHeader portal="study" user={user} />
    <section className="study-dash-hero page-shell"><div><p className="dash-overline">PRIVATE STUDY DESK · {new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short" }).toUpperCase()}</p><h1>Good to see you,<br />{user.name.split(" ")[0]}.</h1><p>Find papers in progress, open completed practice papers, and return to your results.</p><div className="study-dash-hero__actions"><Link href="/papershapers/membership">Free & Study Plus →</Link><SignOutButton /></div></div></section>
    <section className="study-dash-grid page-shell">
      <article className="dash-primary"><span className="dash-label">NEXT SESSION</span><h2>Build a focused<br />mock paper.</h2><p>Choose Class 1–12, stream, subject, textbook chapters, and paper length before generation begins.</p><Link href="/papershapers/tests/new">Create a curriculum test →</Link></article>
      <article className="study-plan"><span className="dash-label">BOARD PRACTICE</span><h3>Class 10 and 12 Maths</h3><div><Link href="/papershapers/tests/new?grade=10&mode=board-mock">Class 10 Maths Standard</Link></div><div><Link href="/papershapers/tests/new?grade=12&mode=board-mock">Class 12 Maths</Link></div></article>
      <article className="study-plan"><span className="dash-label">HELP WITH PRACTICE</span><h3>Find your next step</h3><div><Link href="/papershapers/study-guide#paper-faq">Paper help and FAQs</Link></div><div><Link href="/papershapers/papers">Open your paper archive</Link></div></article>
    </section>
    <section className="history-section page-shell"><StudyPaperLibrary /><div className="dashboard-heading study-request-heading"><div><p className="dash-label">REQUEST HISTORY</p><h2>Recent paper briefs</h2></div><SignOutButton /></div><div className="history-table"><div className="history-row history-head"><span>Subject</span><span>Class</span><span>Intent</span><span>Status</span><span>Paper</span><span>Date</span></div>{requests.map((item) => <div className="history-row" key={item.id}>{item.paper_id ? <Link className="history-paper-link" href={`/papershapers/papers/${item.paper_id}`}>{item.subject}{item.is_demo ? <small> SAMPLE</small> : null}</Link> : <strong>{item.subject}{item.is_demo ? <small> SAMPLE</small> : null}</strong>}<span>{item.grade}</span><span>{item.focus}</span><span>{item.status}</span>{item.paper_id ? <Link className="history-paper-link" href={`/papershapers/papers/${item.paper_id}`}>Open paper →</Link> : <span>—</span>}<span>{new Date(item.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span></div>)}</div></section>
  </main>;
}
