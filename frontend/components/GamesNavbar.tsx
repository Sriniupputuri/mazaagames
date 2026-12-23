"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { Icon } from "@iconify/react";
import { openSignIn } from "./AuthModal";
import SearchPanel from "./SearchPanel";
import type { CategoryFilter, CategoryItem } from "./CategorySection";
import Avatar from "@mazaa/shared/components/Avatar";
import { useAuth } from "@mazaa/shared/contexts/AuthContext";
import type { Game } from "@mazaa/shared/types";

/*
 * Top bar of the home and game pages: logo, search, promo pills, YouTube, profile (or "Sign in")
 * and two rows of small links. It's 3.5rem high (5rem on desktops); GenreNav and the page's
 * scroll offsets rely on that. Narrower desktops hide some pills so everything stays on one line.
 */

interface Props {
  query: string;
  onSearch: (query: string) => void;
  /** For the panel under the search box */
  games: Game[];
  genres: CategoryItem[];
  onGenre: (filter: CategoryFilter | null, label: string) => void;
  /** Show all results for what is typed (Enter, or "Show all") */
  onShowResults: () => void;
  /** The page behind already lists the results, so clicking next to the panel shows them too */
  resultsOnPage?: boolean;
  /** Clicking the logo while already on the home page, where its link does nothing */
  onLogo?: () => void;
}

interface Promo {
  id: string;
  label: string;
  /** Where it goes. Leave empty until it exists: the pill then says "Coming soon". */
  href: string;
  /** Text on the pill; none = a round, icon-only button. */
  text?: ReactNode;
  icons: ReactNode;
  className: string;
}

// The bar itself has no background, so games scroll into view behind it: each item carries its
// own tinted glass to stay readable.
const GLASS = "bg-[rgba(74,42,140,0.65)] backdrop-blur-xl border border-white/10 hover:bg-[rgba(98,64,168,0.8)] transition-colors";
const PILL = `h-14 rounded-full ${GLASS}`;
const SMALL_CAPS = "text-xs font-extrabold uppercase leading-tight text-left text-white/80";

const PROMOS: Promo[] = [
  {
    id: "app",
    label: "Play on app",
    href: "",
    text: <span className={SMALL_CAPS}>Play<br />on app</span>,
    icons: (
      <>
        <Icon icon="simple-icons:apple" className="w-7 h-7 text-white" aria-hidden />
        <Icon icon="logos:google-play-icon" className="w-6 h-6" aria-hidden />
      </>
    ),
    className: "hidden xl:flex pl-4 pr-5",
  },
  {
    id: "steam",
    label: "Steam games",
    href: "",
    text: <span className={SMALL_CAPS}>Steam<br />games</span>,
    icons: (
      <span className="w-12 h-12 rounded-full flex items-center justify-center bg-gradient-to-b from-[#0b1d4d] to-[#1387b8]">
        <Icon icon="simple-icons:steam" className="w-8 h-8 text-white" aria-hidden />
      </span>
    ),
    className: "hidden 2xl:flex pl-1 pr-5",
  },
  {
    id: "no-ads",
    label: "No ads",
    href: "",
    text: <span className="text-base font-bold text-white whitespace-nowrap">No Ads</span>,
    icons: (
      <span className="relative w-12 h-12 rounded-full flex items-center justify-center bg-[#ffc89a] text-[#160042] text-lg font-black overflow-hidden" aria-hidden>
        AD
        <span className="absolute inset-0 rounded-full border-4 border-[#ff5a36]" />
        <span className="absolute w-full h-1 bg-[#ff5a36] rotate-45" />
      </span>
    ),
    className: "hidden 2xl:flex pl-1 pr-5",
  },
  {
    id: "challenge",
    label: "Game challenge",
    href: "",
    text: <span className={`${SMALL_CAPS} text-[#ffcc99]!`}>Game<br />challenge</span>,
    icons: <Icon icon="fluent-emoji:trophy" className="w-10 h-10" aria-hidden />,
    className: "hidden xl:flex pl-3 pr-5 bg-[rgba(112,56,66,0.75)]!",
  },
  {
    id: "youtube",
    label: "YouTube",
    href: "",
    icons: (
      <span className="w-12 h-12 rounded-full flex items-center justify-center bg-[#f01d1d]">
        <Icon icon="simple-icons:youtube" className="w-7 h-7 text-white" aria-hidden />
      </span>
    ),
    className: "hidden lg:flex w-14 justify-center",
  },
];

const LINK_ROWS = [
  [
    { label: "About us", href: "/about", color: "#a3e635" },
    { label: "Blog", href: "/blog", color: "#c4a7ff" },
  ],
  [
    { label: "For developers", href: "/developers", color: "#ffc04d" },
    { label: "Contacts", href: "/contact", color: "#cfc4ea" },
  ],
];

function PromoPill({ promo, soon, onSoon }: { promo: Promo; soon: boolean; onSoon: () => void }) {
  const className = `relative shrink-0 items-center gap-2 cursor-pointer focus-visible:outline-2 ${PILL} ${promo.className}`;
  const body = (
    <>
      {promo.icons}
      {promo.text}
    </>
  );
  if (promo.href) {
    const external = /^https?:/.test(promo.href);
    return (
      <Link href={promo.href} aria-label={promo.label} className={className} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {body}
      </Link>
    );
  }
  return (
    <button type="button" aria-label={`${promo.label} (coming soon)`} onClick={onSoon} className={className}>
      {body}
      {soon && (
        <span role="status" className="absolute top-full left-1/2 -translate-x-1/2 mt-1.5 px-3 py-1 rounded-lg bg-white text-[#160042] text-xs font-extrabold whitespace-nowrap shadow-lg">
          Coming soon
        </span>
      )}
    </button>
  );
}

export default function GamesNavbar({ query, onSearch, games, genres, onGenre, onShowResults, resultsOnPage = false, onLogo }: Props) {
  const { user, loading: authLoading } = useAuth();
  const [soon, setSoon] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const closeSearch = () => {
    setSearching(false);
    inputRef.current?.blur();
  };
  const showResults = () => {
    closeSearch();
    if (query.trim()) onShowResults();
  };

  useEffect(() => {
    if (!soon) return;
    const id = setTimeout(() => setSoon(null), 2000);
    return () => clearTimeout(id);
  }, [soon]);

  return (
    <>
    {/* Blurs the page while searching: over everything but the navbar */}
    {searching && (
      <div
        data-search-backdrop
        onMouseDown={(e) => e.preventDefault()}
        onClick={resultsOnPage ? showResults : closeSearch}
        className="fixed inset-0 z-[35] bg-[rgba(30,6,80,0.72)] backdrop-blur-md transition-opacity duration-200 starting:opacity-0"
      />
    )}
    <header className="sticky top-0 z-40 w-full h-14 lg:h-20 flex items-center gap-2 lg:gap-1.5 pr-4 md:pr-6 lg:pr-8 pointer-events-none *:pointer-events-auto">
      {/* On desktops the logo is sized and placed so its "M" is centred above the genre sidebar */}
      <Link
        href="/"
        onClick={onLogo}
        aria-label="Mazaa Games home"
        className="shrink-0 ml-2 lg:ml-[0.48rem] lg:mr-2 rounded-xl transition-transform hover:scale-[1.03] focus-visible:outline-2"
      >
        <Image
          src="/brand/mazaa-games-full-logo-small.webp"
          alt="Mazaa Games"
          width={400}
          height={133}
          unoptimized
          loading="eager"
          draggable={false}
          className="w-28 sm:w-36 lg:w-[12.125rem] h-auto select-none"
        />
      </Link>

      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          showResults();
        }}
        // Tabbing out of the box and its panel closes it
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setSearching(false)}
        onKeyDown={(e) => {
          if (e.key !== "Escape") return;
          onSearch("");
          closeSearch();
        }}
        className="relative flex-1 min-w-0 lg:max-w-60"
      >
        <Icon icon="lucide:search" className="absolute z-10 left-3.5 lg:left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-white/60 pointer-events-none" aria-hidden />
        <input
          ref={inputRef}
          type="text"
          autoComplete="off"
          enterKeyHint="search"
          value={query}
          onChange={(e) => onSearch(e.target.value)}
          onFocus={() => setSearching(true)}
          placeholder="Search"
          aria-label="Search games"
          // 16px on phones: iOS zooms the page in on smaller inputs
          className={`w-full h-10 lg:h-14 pl-10 lg:pl-12 pr-10 rounded-full text-base font-semibold text-white placeholder-white/60 outline-none focus:border-[#ff9800] ${GLASS}`}
        />
        {query && (
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()} // the cursor stays in the box
            onClick={() => onSearch("")}
            aria-label="Clear search"
            className="absolute right-1 lg:right-3 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full text-white/60 hover:text-white cursor-pointer"
          >
            <Icon icon="lucide:x" className="w-4 h-4" aria-hidden />
          </button>
        )}
        {searching && (
          <SearchPanel
            query={query}
            games={games}
            genres={genres}
            onGenre={(filter, label) => {
              closeSearch();
              onGenre(filter, label);
            }}
            onShowAll={showResults}
          />
        )}
      </form>

      {PROMOS.map((promo) => (
        <PromoPill key={promo.id} promo={promo} soon={soon === promo.id} onSoon={() => setSoon(promo.id)} />
      ))}

      {user ? (
        <Link
          href="/profile"
          title={user.username}
          aria-label="Your profile"
          className={`shrink-0 w-10 h-10 lg:w-14 lg:h-14 flex items-center justify-center rounded-full ${GLASS} focus-visible:outline-2`}
        >
          {user.avatar ? (
            <Avatar id={user.avatar} name={user.username} className="w-8 h-8 lg:w-12 lg:h-12 text-lg" />
          ) : (
            <span className="w-8 h-8 lg:w-12 lg:h-12 flex items-center justify-center rounded-full bg-[#cfe3dc] text-[#160042] text-lg font-black">
              {user.username.charAt(0).toUpperCase()}
            </span>
          )}
        </Link>
      ) : authLoading ? (
        // Not known yet: an empty circle, so signed-in players don't see "Sign in" flash by
        <span className={`shrink-0 w-10 h-10 lg:w-14 lg:h-14 rounded-full ${GLASS}`} aria-hidden />
      ) : (
        <Link
          href="/login"
          // The pop-up; opening the link in a new tab still gives the /login page
          onClick={(e) => {
            if (e.ctrlKey || e.metaKey || e.shiftKey) return;
            e.preventDefault();
            openSignIn();
          }}
          className="shrink-0 h-10 lg:h-14 px-4 lg:px-6 flex items-center rounded-full bg-[#ff9800] text-sm lg:text-base font-extrabold whitespace-nowrap text-[#160042] hover:brightness-110 transition focus-visible:outline-2"
        >
          Sign in
        </Link>
      )}

      <nav aria-label="Site" className="hidden lg:flex flex-col items-end gap-1 ml-auto shrink-0">
        {LINK_ROWS.map((row, i) => (
          <div key={i} className="flex gap-1">
            {row.map(({ label, href, color }) => (
              <Link
                key={href}
                href={href}
                className="px-2.5 py-1 rounded-lg text-xs font-extrabold uppercase whitespace-nowrap text-[#160042] hover:brightness-110 transition focus-visible:outline-2"
                style={{ background: color }}
              >
                {label}
              </Link>
            ))}
          </div>
        ))}
      </nav>
    </header>
    </>
  );
}
