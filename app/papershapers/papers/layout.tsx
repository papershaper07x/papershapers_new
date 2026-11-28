import type { Metadata } from "next";
import "../paper-generation.css";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function PrivatePaperLayout({ children }: { children: React.ReactNode }) { return children; }
