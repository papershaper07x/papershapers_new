import type { Metadata } from "next";
import { SITE_ORIGIN } from "../lib/site";
import { inter, sourceSerif, jetbrainsMono } from "./fonts";
import "./globals.css";
import "./portal-ui.css";
import { MeasurementPreferences } from "./components/MeasurementPreferences";
import { Suspense } from "react";
import { DEFAULT_BETTERSTACK_TOKEN, DEFAULT_HOME_ANALYTICS_TOKEN } from "../lib/browser-monitoring";

export async function generateMetadata(): Promise<Metadata> {
  const origin = SITE_ORIGIN;

  return {
    manifest: "/manifest.webmanifest",
    appleWebApp: { capable: true, title: "Paper Shapers", statusBarStyle: "default" },
    metadataBase: new URL(origin),
    title: { default: "Paper Shapers — A house of useful ideas", template: "%s · Paper Shapers" },
    description: "Practical digital products for learning and local discovery.",
    icons: { icon: "/favicon.svg", shortcut: "/favicon.svg", apple: "/app-icon-192.png" },
    openGraph: {
      type: "website",
      siteName: "Paper Shapers",
      title: "Two ideas. One useful internet.",
      description: "Explore practical tools for learning and neighbourhood discovery.",
      images: [{ url: `${origin}/opengraph-image`, width: 1200, height: 630, alt: "Paper Shapers — Two ideas. One useful internet." }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Two ideas. One useful internet.",
      description: "A house of practical digital products by Paper Shapers.",
      images: [`${origin}/opengraph-image`],
    },
  };
}


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const measurementEnabled = process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_MONITORING_ENABLED !== "false" && (process.env.VERCEL !== "1" || process.env.VERCEL_ENV === "production");
  return (
    <html lang="en" className={`${inter.variable} ${sourceSerif.variable} ${jetbrainsMono.variable}`}>
      <body>
        <a className="skip-link" href="#main-content">Skip to content</a>
        <div id="main-content" tabIndex={-1}>{children}</div>
        <Suspense fallback={null}>
          <MeasurementPreferences
            tokens={{ home: measurementEnabled ? process.env.NEXT_PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN || DEFAULT_HOME_ANALYTICS_TOKEN : "", study: measurementEnabled ? process.env.NEXT_PUBLIC_CLOUDFLARE_STUDY_TOKEN || "" : "", nearby: measurementEnabled ? process.env.NEXT_PUBLIC_CLOUDFLARE_NEARBY_TOKEN || "" : "" }}
            betterStackToken={measurementEnabled && process.env.NEXT_PUBLIC_BETTERSTACK_ENABLED !== "false" ? process.env.NEXT_PUBLIC_BETTERSTACK_TOKEN || DEFAULT_BETTERSTACK_TOKEN : ""}
          />
        </Suspense>
      </body>
    </html>
  );
}
