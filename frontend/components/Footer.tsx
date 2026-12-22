"use client";

import Link from "next/link";
import Image from "next/image";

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
  { label: "FAQ",              href: "#" },
  { label: "Contact Us",       href: "/contact" },
  { label: "Privacy Policy",   href: "/privacy" },
  { label: "Terms of Service", href: "/terms" },
];
const ABOUT_LINKS = [
  { label: "About Mazaa Games", href: "/about" },
  { label: "Blog",            href: "/blog" },
  { label: "For Developers",  href: "/developers" },
  { label: "Careers",         href: "/careers" },
];

const SOCIALS = [
  {
    label: "YouTube",
    path: "M23 7s-.3-1.9-1.2-2.7c-1.1-1.2-2.4-1.2-3-1.3C16.4 3 12 3 12 3s-4.4 0-6.8.1c-.6 0-1.9.1-3 1.3C1.3 5.1 1 7 1 7S.7 9.1.7 11.2v2c0 2.1.3 4.2.3 4.2s.3 1.9 1.2 2.7c1.1 1.2 2.6 1.1 3.3 1.2C7.2 21.4 12 21.4 12 21.4s4.4 0 6.8-.2c.6-.1 1.9-.1 3-1.3.9-.8 1.2-2.7 1.2-2.7s.3-2.1.3-4.2v-2C23.3 9.1 23 7 23 7zM9.7 15.5V8.4l6.6 3.6-6.6 3.5z",
  },
  {
    label: "Instagram",
    path: "M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z",
  },
  {
    label: "TikTok",
    path: "M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.5a8.27 8.27 0 004.83 1.56V6.62a4.85 4.85 0 01-1.06.07z",
  },
];

interface Props {
  onCategorySelect?: (category: string | null, label: string) => void;
}

export default function Footer({ onCategorySelect }: Props) {
  return (
    <footer
      style={{
        background: "rgba(11,0,33,0.88)",
        borderTop: "1px solid rgba(255,255,255,0.08)",
        backdropFilter: "blur(20px)",
      }}
    >
      <div className="max-w-screen-2xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">

          {/* Brand + socials */}
          <div className="flex flex-col gap-4">
            <div>
              {/* Full-name brand logo (animated GIF, 2.6 MB): lazy, so it only loads once the footer is scrolled to */}
              <Link href="/" aria-label="Mazaa Games home" className="inline-block mb-1">
                <Image
                  src="/brand/mazaa-games-full-logo.gif"
                  alt="Mazaa Games"
                  width={1500}
                  height={500}
                  unoptimized
                  loading="lazy"
                  className="w-[180px] h-auto"
                />
              </Link>
              <p className="text-white/50 text-sm font-semibold mt-2">
                Play the world&apos;s best free games
              </p>
            </div>
            <div className="flex gap-3">
              {SOCIALS.map(({ label, path }) => (
                <button
                  key={label}
                  aria-label={label}
                  className="w-9 h-9 rounded-full flex items-center justify-center transition-opacity hover:opacity-70 cursor-pointer"
                  style={{ background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.2)" }}
                >
                  <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                    <path d={path} />
                  </svg>
                </button>
              ))}
            </div>
          </div>

          {/* Popular — interactive category filter */}
          <div>
            <h3 className="text-xs font-extrabold tracking-widest mb-4" style={{ color: "#ff9800" }}>
              POPULAR
            </h3>
            <ul className="space-y-2.5">
              {POPULAR_LINKS.map(({ label, category }) => (
                <li key={label}>
                  <button
                    onClick={() => onCategorySelect?.(category, label)}
                    className="text-sm font-semibold text-white/60 hover:text-orange-400 transition-colors text-left cursor-pointer"
                  >
                    {label}
                  </button>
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
