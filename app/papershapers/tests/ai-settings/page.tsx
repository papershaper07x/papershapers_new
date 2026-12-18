import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "../../../../lib/auth";
import { SiteHeader } from "../../../components/SiteChrome";
import { GeminiCredentialForm } from "./gemini-credential-form";
import "../../paper-generation.css";

export const dynamic = "force-dynamic";

export default async function StudyAiSettings() {
  if (process.env.STUDY_PERSONAL_GEMINI_ENABLED !== "true") notFound();
  const user = await getCurrentUser();
  if (!user) redirect("/auth?next=%2Fpapershapers%2Ftests%2Fai-settings&mode=login");

  return <>
    <SiteHeader portal="study" user={user} />
    <main className="study-information">
      <article className="legal-page page-shell">
        <Link className="text-link" href="/papershapers/tests/new">Back to the paper planner</Link>
        <h1>Study AI settings</h1>
        <p>Save a Gemini API key from your own Google Cloud project to use when you choose personal Gemini for chapter practice or a full Maths board mock. The key is encrypted when stored. You can replace or remove it here.</p>
        <p>Google applies your project’s limits and billing settings. Check those in <a href="https://aistudio.google.com/">Google AI Studio</a> first. Google may use free-tier prompts and outputs to improve its products. Personal Gemini sends curriculum, paper settings and generated questions for checking.</p>
        <h2>Connect your key</h2>
        <ol><li>In Google AI Studio, create a Gemini API key for your project.</li><li>Review your project’s usage limits and billing settings, then save the key below.</li><li>Return to the paper planner and select “Use my Gemini key for this paper”.</li></ol>
        <p>Check <a href="https://aistudio.google.com/docs/terms">Google’s Gemini API terms</a> for account and application eligibility.</p>
        <GeminiCredentialForm />
      </article>
    </main>
  </>;
}
