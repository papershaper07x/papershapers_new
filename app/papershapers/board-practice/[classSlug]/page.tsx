import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "../../../components/SiteChrome";
import { canonicalUrl, pageMetadata } from "../../../../lib/seo";
import { OfficialStudyLinks } from "../../official-study-links";
import { ShareSample } from "../share-sample";

const samples = {
  "class-10": {
    grade: "10", subject: "Maths Standard", sampleUrl: "https://cbseacademic.nic.in/SQP_CLASSX_2026-27.html",
    questions: [
      { topic: "Quadratic equations", prompt: "Find the roots of x² − 7x + 10 = 0 by factorisation.", explanation: "Find two numbers whose sum is 7 and product is 10: 2 and 5. Then (x − 2)(x − 5) = 0, so x = 2 or x = 5." },
      { topic: "Arithmetic progressions", prompt: "The first term is 7 and the common difference is 3. Find the tenth term and the sum of the first ten terms.", explanation: "The tenth term is 7 + 9 × 3 = 34. Pair the first and tenth terms, the second and ninth terms, and so on. Five pairs of 41 give 205." },
      { topic: "Trigonometry", prompt: "A right triangle has hypotenuse 10 cm. The side opposite angle θ is 6 cm. Find tan θ.", explanation: "By Pythagoras, the adjacent side is √(100 − 36) = 8 cm. Therefore tan θ = 6/8 = 3/4." },
    ],
  },
  "class-12": {
    grade: "12", subject: "Maths (041)", sampleUrl: "https://cbseacademic.nic.in/SQP_CLASSXII_2026-27.html",
    questions: [
      { topic: "Applications of derivatives", prompt: "On which open intervals is f(x) = x³ − 6x² + 9x increasing?", explanation: "The derivative is 3(x − 1)(x − 3). It is positive for x < 1 and x > 3. The open intervals are (−∞, 1) and (3, ∞)." },
      { topic: "Determinants", prompt: "A 2 × 2 matrix has first row (2, 1) and second row (3, 4). Find its determinant and say whether it is invertible.", explanation: "The determinant is 2 × 4 − 1 × 3 = 5. Since this is nonzero, the matrix is invertible." },
      { topic: "Conditional probability", prompt: "Suppose P(B) = 0.5 and P(A ∩ B) = 0.3. Find P(A | B).", explanation: "Condition on B by dividing the intersection probability by P(B). The result is 0.3 ÷ 0.5 = 0.6." },
    ],
  },
} as const;

function getSample(slug: string) {
  if (slug !== "class-10" && slug !== "class-12") notFound();
  return samples[slug];
}

export const dynamicParams = false;
export function generateStaticParams() { return Object.keys(samples).map((classSlug) => ({ classSlug })); }

export async function generateMetadata({ params }: { params: Promise<{ classSlug: string }> }): Promise<Metadata> {
  const { classSlug } = await params;
  const { grade, subject } = getSample(classSlug);
  return pageMetadata(`/papershapers/board-practice/${classSlug}`, `CBSE Class ${grade} ${subject} practice questions with solutions`, `Try three original Class ${grade} Maths questions with worked solutions and official CBSE board preparation links. No sign-in required.`);
}

export default async function BoardPracticePage({ params }: { params: Promise<{ classSlug: string }> }) {
  const { classSlug } = await params;
  const { grade, subject, sampleUrl, questions } = getSample(classSlug);
  const title = `Class ${grade} ${subject} practice`;
  return <main className="study-information">
    <SiteHeader portal="study" />
    <article className="legal-page page-shell">
      <p className="kicker">Free board preparation · CBSE 2026–27</p>
      <h1>{title}</h1>
      <p>Try these three original Paper Shapers questions on paper. Open each worked solution when you’re ready to check your answer.</p>
      <p><Link className="button button--accent" href={`/papershapers/board-practice/${classSlug}/revision`}>Start a full 80-mark revision paper</Link></p>
      <ol className="faq-list">{questions.map(({ topic, prompt, explanation }) => <li key={topic}>
        <h2>{topic}</h2><p>{prompt}</p><details><summary>Show worked solution</summary><p>{explanation}</p></details>
      </li>)}</ol>
      <h2>Prepare for the full paper</h2>
      <p><a href={sampleUrl}>Official CBSE Class {grade} sample papers and marking schemes</a></p>
      <p><OfficialStudyLinks /></p>
      <p>These starter questions are independent practice. You can also sign in and request an 80-mark board mock.</p>
      <div className="hero-actions"><Link className="button button--accent" href={`/papershapers/tests/new?grade=${grade}&mode=board-mock`}>Open the paper planner</Link><ShareSample url={canonicalUrl(`/papershapers/board-practice/${classSlug}`)} title={title} /></div>
    </article>
    <SiteFooter portal="study" />
  </main>;
}
