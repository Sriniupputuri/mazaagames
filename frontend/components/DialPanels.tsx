"use client";

import Link from "next/link";
import { DEVELOPER_URL } from "@mazaa/shared/lib/urls";
import { useRouter } from "next/navigation";
import { api } from "@mazaa/shared/lib/api";
import {
  BLOG_TEXT, CAREERS_TEXT, CONTACT_CARDS, CONTACT_EMAIL, DEV_REQUIREMENTS, DEV_STEPS,
  PRIVACY_SECTIONS, SOCIALS, TERMS_SECTIONS, type Section,
} from "@/components/siteContent";

/*
 * Compact versions of the site's info pages, for the pop-ups the dial opens over the
 * logo bubble on the bubbles page. Each one's direct children are its sections, which
 * DialPopup slides in one after another. The words come from siteContent.ts, shared
 * with the pages.
 */

const INK = "#160042";
const SOFT = "rgba(22,0,66,0.72)";
const ORANGE = "#ff9800";

function Title({ kicker, children }: { kicker?: string; children: React.ReactNode }) {
  return (
    <div className="pr-8">
      {kicker && <p className="text-xs font-extrabold tracking-widest uppercase" style={{ color: ORANGE }}>{kicker}</p>}
      <h2 className="text-lg font-extrabold" style={{ color: INK }}>{children}</h2>
    </div>
  );
}

function FullPage({ href, children = "Full page" }: { href: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2 pt-1">
      <a href={`mailto:${CONTACT_EMAIL}`} className="dial-popup-btn">{CONTACT_EMAIL}</a>
      <Link href={href} className="dial-popup-btn ml-auto">{children}</Link>
    </div>
  );
}

/** Terms and Privacy: numbered sections of text. */
function LegalPanel({ title, sections, href }: { title: string; sections: Section[]; href: string }) {
  return (
    <div className="space-y-3">
      <Title>{title}</Title>
      {sections.map((s) => (
        <div key={s.heading} className="dial-popup-card p-3">
          <p className="text-sm font-extrabold mb-1" style={{ color: INK }}>{s.heading}</p>
          <div className="space-y-1.5">
            {s.body.map((p, i) => (
              <p key={i} className="text-xs font-medium leading-relaxed" style={{ color: SOFT }}>{p}</p>
            ))}
          </div>
        </div>
      ))}
      <FullPage href={href} />
    </div>
  );
}

export const TermsPanel = () => <LegalPanel title="Terms of Service" sections={TERMS_SECTIONS} href="/terms" />;
export const PrivacyPanel = () => <LegalPanel title="Privacy Policy" sections={PRIVACY_SECTIONS} href="/privacy" />;

/** Careers and Blog: one short message. */
function NotePanel({ kicker, title, text, subject, href }: { kicker: string; title: string; text: string; subject: string; href: string }) {
  return (
    <div className="space-y-4">
      <Title kicker={kicker}>{title}</Title>
      <p className="dial-popup-card p-3 text-sm font-medium leading-relaxed" style={{ color: SOFT }}>{text}</p>
      <div className="flex flex-wrap items-center gap-2">
        <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}`} className="dial-popup-btn is-primary">
          Email us
        </a>
        <Link href={href} className="dial-popup-btn ml-auto">Full page</Link>
      </div>
    </div>
  );
}

export const CareersPanel = () => (
  <NotePanel kicker="Careers" title="Join our team" text={CAREERS_TEXT} subject="Careers at Mazaa Games" href="/careers" />
);
export const BlogPanel = () => (
  <NotePanel kicker="Blog" title="Coming soon" text={BLOG_TEXT} subject="Blog updates" href="/blog" />
);

export function DevelopersPanel() {
  return (
    <div className="space-y-3">
      <Title kicker="For developers">Publish your HTML5 game</Title>
      {DEV_STEPS.map((s) => (
        <div key={s.heading} className="dial-popup-card p-3">
          <p className="text-sm font-extrabold mb-1" style={{ color: INK }}>{s.heading}</p>
          <p className="text-xs font-medium leading-relaxed" style={{ color: SOFT }}>{s.body}</p>
        </div>
      ))}
      <div className="dial-popup-card p-3">
        <p className="text-sm font-extrabold mb-2" style={{ color: INK }}>Submission requirements</p>
        <ul className="space-y-1.5">
          {DEV_REQUIREMENTS.map((r) => (
            <li key={r} className="flex items-start gap-2 text-xs font-medium leading-relaxed" style={{ color: SOFT }}>
              <span style={{ color: ORANGE }}>&#10003;</span>
              {r}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Link href={DEVELOPER_URL} className="dial-popup-btn is-primary">Open the developer portal</Link>
        <Link href="/developers" className="dial-popup-btn ml-auto">Full page</Link>
      </div>
    </div>
  );
}

export function ContactPanel() {
  const router = useRouter();
  const playRandom = async () => {
    try {
      const games = await api.getGames();
      if (games.length) router.push(`/games/${games[Math.floor(Math.random() * games.length)].slug}`);
    } catch {
      // no games available: stay put
    }
  };

  return (
    <div className="space-y-4">
      <Title kicker="Contact">We&apos;d love to hear from you</Title>
      <a
        href={`mailto:${CONTACT_EMAIL}`}
        className="block text-center text-2xl font-extrabold tracking-tight hover:opacity-80 transition-opacity"
        style={{ color: INK }}
      >
        {CONTACT_EMAIL}
      </a>
      <div className="grid grid-cols-2 gap-2">
        {CONTACT_CARDS.map((c) => (
          <a key={c.heading} href={c.href} className="dial-popup-card p-3 block hover:-translate-y-0.5 transition-transform">
            <p className="text-sm font-extrabold" style={{ color: INK }}>{c.heading}</p>
            <p className="text-xs font-bold mt-0.5" style={{ color: ORANGE }}>{c.label}</p>
          </a>
        ))}
      </div>
      <div className="flex items-center justify-center gap-3">
        <span className="text-xs font-bold" style={{ color: SOFT }}>Follow us</span>
        {SOCIALS.map(({ label, href, path }) => (
          <a
            key={label}
            href={href}
            aria-label={label}
            className="w-9 h-9 rounded-full flex items-center justify-center transition-opacity hover:opacity-70"
            style={{ background: INK }}
          >
            <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
              <path d={path} />
            </svg>
          </a>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button type="button" onClick={playRandom} className="dial-popup-btn is-primary cursor-pointer">Play a surprise game</button>
        <Link href="/contact" className="dial-popup-btn ml-auto">Full page</Link>
      </div>
    </div>
  );
}
