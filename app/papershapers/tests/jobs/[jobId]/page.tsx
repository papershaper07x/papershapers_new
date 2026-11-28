import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "../../../../../lib/auth";
import { SiteHeader } from "../../../../components/SiteChrome";
import { PaperJobStatus } from "./paper-job-status";
import "../../../paper-generation.css";

export default async function PaperJobPage({ params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(jobId)) notFound();
  const user = await getCurrentUser();
  if (!user) redirect(`/auth?next=${encodeURIComponent(`/papershapers/tests/jobs/${jobId}`)}&mode=login`);
  return <>
    <SiteHeader portal="study" user={user} />
    <main className="study-information"><div className="legal-page page-shell">
      <Link className="text-link" href="/papershapers/dashboard">Back to my study desk</Link>
      <h1>Paper status</h1>
      <PaperJobStatus jobId={jobId} />
    </div></main>
  </>;
}
