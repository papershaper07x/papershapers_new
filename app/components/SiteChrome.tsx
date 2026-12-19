"use client";
import { siteHref } from "../../lib/seo";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { StudyFinder } from "../papershapers/study-finder";
import { portalDashboardUrl, portalUrls } from "../../lib/portals";

type Portal = "study" | "marketplace";

const portalIdentity = {
  study: { label: "Study", mark: "∑", home: portalUrls.study },
  marketplace: { label: "Nearby", mark: "⌖", home: portalUrls.marketplace },
};

export function SiteHeader({ portal, user }: { portal?: Portal; user?: { name: string } | null }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const identity = portal ? portalIdentity[portal] : null;
  return (
    <header className={`site-header ${portal ? `site-header--${portal}` : "site-header--home"}`}>
      <div className="site-header__inner page-shell">
        <Link prefetch={false} className="brand" href={portalUrls.home} aria-label="Paper Shapers home">
          <span className="brand-mark">P/S</span>
          <span>Paper Shapers{identity && <small>{identity.label}</small>}</span>
        </Link>
        <button className="menu-button" aria-expanded={open} aria-controls="primary-nav" onClick={() => setOpen(!open)}>
          <span className="sr-only">Toggle menu</span><i></i><i></i>
        </button>
        <nav id="primary-nav" className={open ? "nav nav--open" : "nav"} aria-label="Primary navigation" onClick={(event) => {
          if ((event.target as HTMLElement).closest("a")) setOpen(false);
        }} onKeyDown={(event) => { if (event.key === "Escape") { setOpen(false); event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(".menu-button")?.focus(); } }}>
          {portal === "study" && <StudyFinder key={pathname} />}
          {portal === "study" && <>
            <Link prefetch={false} href={siteHref('/papershapers')} aria-current={pathname === "/papershapers" ? "page" : undefined}>Study home</Link>
            <Link prefetch={false} href={siteHref('/papershapers/tests/new')} aria-current={pathname.startsWith("/papershapers/tests/new") ? "page" : undefined}>Create a paper</Link>
            <Link prefetch={false} href={siteHref('/papershapers/study-guide')} aria-current={pathname.startsWith("/papershapers/study-guide") ? "page" : undefined}>Help</Link>
            <details className="study-nav-more"><summary>Explore</summary><div>
              <Link prefetch={false} href={siteHref('/syllabus')}>Curriculum</Link>
              <Link prefetch={false} href={siteHref('/papershapers/how-it-works')}>How it works</Link>
              <Link prefetch={false} href={siteHref('/papershapers/membership')}>Free &amp; Study Plus</Link>
              <Link prefetch={false} href={siteHref('/papershapers/for-teachers')}>For teachers</Link>
              <Link prefetch={false} href={siteHref('/papershapers/contact')}>Contact</Link>
            </div></details>
          </>}
          {portal === "marketplace" && <><Link prefetch={false} href={siteHref('/noticeboard#board')}>Explore nearby</Link><Link prefetch={false} href={siteHref('/noticeboard#principles')}>How it works</Link><Link prefetch={false} href={siteHref('/noticeboard/post')}>Post a notice</Link><Link prefetch={false} href={siteHref('/noticeboard/promotions')}>Promotions</Link></>}
          {!portal && <Link prefetch={false} href="/#ideas">The products</Link>}
          {!portal && <><a className="portal-switch" href={portalUrls.study}>Study</a><a className="portal-switch" href={portalUrls.marketplace}>Nearby</a></>}
          {user && portal ? <a className="nav-pill" href={portalDashboardUrl(portal)}>{portal === "study" ? "My study desk" : `Hi, ${user.name.split(" ")[0]} · Dashboard`}</a> : <Link prefetch={false} className="nav-pill" href={`/auth?next=${encodeURIComponent(portal ? portalDashboardUrl(portal) : "/papershapers/dashboard")}`}>{portal === "study" ? "Sign in to practise" : "Sign in"} ↗</Link>}
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter({ portal }: { portal?: Portal }) {
  return (
    <footer className={`site-footer ${portal ? `site-footer--${portal}` : ""}`}>
      <div className="page-shell footer-grid">
        {portal === "study" ? <><div><span className="brand-mark brand-mark--light">∑</span><p>CBSE practice that keeps<br />the learner in the loop.</p></div><div><p className="footer-label">Study paths</p><Link prefetch={false} href={siteHref('/papershapers/tests/new')}>Create a paper</Link><Link prefetch={false} href={siteHref('/syllabus')}>Curriculum</Link><Link prefetch={false} href={siteHref('/papershapers/how-it-works')}>How it works</Link><Link prefetch={false} href={siteHref('/papershapers/study-guide')}>Study guide &amp; FAQs</Link><Link prefetch={false} href={siteHref('/papershapers/journal')}>Journal &amp; student notes</Link></div><div><p className="footer-label">Talk with us</p><Link prefetch={false} href={siteHref('/papershapers/membership')}>Study Plus &amp; contributions</Link><Link prefetch={false} href={siteHref('/papershapers/mobile')}>Install the mobile app</Link><Link prefetch={false} href={siteHref('/papershapers/for-teachers')}>Teachers &amp; coaching teams</Link><Link prefetch={false} href={siteHref('/papershapers/contact')}>Contact &amp; feedback</Link><Link prefetch={false} href={siteHref('/papershapers/dedication')}>A small dedication</Link><a href="mailto:hello@papershapers.in">hello@papershapers.in</a></div><div className="footer-note"><p>Practice.<br />Reflect.<br />Repeat.</p></div></> : <><div><span className="brand-mark brand-mark--light">P/S</span><p>A house of useful ideas,<br />shaped in India.</p></div><div><p className="footer-label">{portal === "marketplace" ? "Nearby paths" : "Explore"}</p>{portal === "marketplace" ? <><Link prefetch={false} href={siteHref('/noticeboard')}>Explore the board</Link><Link prefetch={false} href={siteHref('/noticeboard/guides')}>Neighbourhood guides</Link><Link prefetch={false} href={siteHref('/noticeboard/safety')}>Safety policy</Link><a href={portalUrls.home}>Paper Shapers home</a></> : <><a href={portalUrls.study}>Study</a><a href={portalUrls.marketplace}>Nearby</a></>}</div><div><p className="footer-label">Contact</p><a href="mailto:hello@papershapers.in">hello@papershapers.in</a><a href="https://www.linkedin.com/company/papershapersai">LinkedIn ↗</a><a href="https://www.instagram.com/papershapers_works/">Instagram ↗</a></div><div className="footer-note"><p>Independent.<br />Curious.<br />Still shaping.</p></div></>}
      </div>
      <div className="page-shell footer-bottom"><span>© {new Date().getFullYear()} Paper Shapers</span><span><Link prefetch={false} href={siteHref('/privacy')}>Privacy</Link> · <Link prefetch={false} href={siteHref('/terms')}>Terms</Link> · <Link prefetch={false} href={siteHref('/cookies')}>Cookies</Link>{portal !== "marketplace" && <> · <Link prefetch={false} href={siteHref('/papershapers/membership')}>Contribute</Link> · <Link prefetch={false} href={siteHref('/papershapers/mobile')}>Mobile app</Link></>} · Made with care, not hype.</span></div>
    </footer>
  );
}

