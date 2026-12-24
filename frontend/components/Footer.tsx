"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { SOCIALS } from "@/components/siteContent";
import { api } from "@mazaa/shared/lib/api";
import type { Game } from "@mazaa/shared/types";

interface FooterCategory {
  label: string;
  category: string | null; // null = clear / show all
}

const POPULAR_LINKS: FooterCategory[] = [
  { label: "Action Games",  category: "Action" },
  { label: "Puzzle Games",  category: "Puzzle" },
  { label: "Racing Games",  category: "Racing" },
  { label: "Sports Games",  category: "Sports" },
  { label: "All Games",     category: null },
];

const HELP_LINKS = [
  { label: "FAQ",              href: "/faq" },
  { label: "Contact Us",       href: "/contact" },
  { label: "Privacy Policy",   href: "/privacy" },
  { label: "Terms of Service", href: "/terms" },
];
const ABOUT_LINKS = [
  { label: "About Mazaa Games", href: "/about" },
  { label: "For Developers",  href: "/developers" },
  { label: "Careers",         href: "/careers" },
];

interface Props {
  /** Use the full page width (for pages that do) instead of a centred column. */
  wide?: boolean;
  /** All games, if the page has them already: only genres with games are listed. Otherwise the footer asks for them. */
  games?: Game[];
  /** Picks a genre on the page itself. Without it, the genres are links to the home page. */
  onCategorySelect?: (category: string | null, label: string) => void;
}

export default function Footer({ wide = false, games, onCategorySelect }: Props) {
  const [loaded, setLoaded] = useState<Game[]>([]);
  const ask = !games;
  useEffect(() => {
    if (ask) api.getGames().then(setLoaded).catch(() => {});
  }, [ask]);
  const popular = POPULAR_LINKS.filter(({ category }) => !category || (games ?? loaded).some((g) => g.category === category));
  const popularClass = "text-sm font-semibold text-white/60 hover:text-orange-400 transition-colors text-left cursor-pointer";

  return (
    <footer>
      <div className={`py-12 ${wide ? "px-4 md:px-6 lg:px-8" : "max-w-screen-2xl mx-auto px-6"}`}>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">

          {/* Brand + socials */}
          <div className="flex flex-col gap-4">
            <div>
              {/* Full-name brand logo (animated): lazy, so it only loads once the footer is scrolled to */}
              <Link href="/" aria-label="Mazaa Games home" className="inline-block mb-1">
                <Image
                  src="/brand/mazaa-games-full-logo-small.webp"
                  alt="Mazaa Games"
                  width={400}
                  height={133}
                  unoptimized
                  loading="lazy"
                  className="w-[11.25rem] h-auto"
                />
              </Link>
              <p className="text-white/50 text-sm font-semibold mt-2">
                Play the world&apos;s best free games
              </p>
            </div>
            {SOCIALS.length > 0 && (
              <div className="flex gap-3">
                {SOCIALS.map(({ label, href, path }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="w-9 h-9 rounded-full flex items-center justify-center transition-opacity hover:opacity-70"
                    style={{ background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.2)" }}
                  >
                    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
                      <path d={path} />
                    </svg>
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Popular — interactive category filter */}
          <div>
            <h3 className="text-xs font-extrabold tracking-widest mb-4" style={{ color: "#ff9800" }}>
              POPULAR
            </h3>
            <ul className="space-y-2.5">
              {popular.map(({ label, category }) => (
                <li key={label}>
                  {onCategorySelect ? (
                    <button onClick={() => onCategorySelect(category, label)} className={popularClass}>{label}</button>
                  ) : (
                    <Link href={category ? `/?${new URLSearchParams({ category, label })}` : "/"} className={popularClass}>{label}</Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Help */}
          <div>
            <h3 className="text-xs font-extrabold tracking-widest mb-4" style={{ color: "#ff9800" }}>
              HELP &amp; SUPPORT
            </h3>
            <ul className="space-y-2.5">
              {HELP_LINKS.map(({ label, href }) => (
                <li key={label}>
                  <Link href={href} className="text-sm font-semibold text-white/60 hover:text-white transition-colors">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* About */}
          <div>
            <h3 className="text-xs font-extrabold tracking-widest mb-4" style={{ color: "#ff9800" }}>
              ABOUT US
            </h3>
            <ul className="space-y-2.5">
              {ABOUT_LINKS.map(({ label, href }) => (
                <li key={label}>
                  <Link href={href} className="text-sm font-semibold text-white/60 hover:text-white transition-colors">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6" style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }}>
          <p className="text-center text-xs font-medium" style={{ color: "rgba(255,255,255,0.3)" }}>
            © {new Date().getFullYear()} Mazaa Games · All games are property of their respective owners
          </p>
        </div>
      </div>
    </footer>
  );
}
