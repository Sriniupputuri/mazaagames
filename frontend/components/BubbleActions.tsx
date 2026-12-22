"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@iconify/react";
import { useAuth } from "@mazaa/shared/contexts/AuthContext";
import { api } from "@mazaa/shared/lib/api";
import { AnimatePresence, MotionConfig } from "motion/react";
import RotaryDial, { type DialItem } from "@/components/RotaryDial";
import DialPopup from "@/components/DialPopup";
import ProfilePanel from "@/components/ProfilePanel";
import AboutPanel from "@/components/AboutPanel";
import { BlogPanel, CareersPanel, ContactPanel, DevelopersPanel, PrivacyPanel, TermsPanel } from "@/components/DialPanels";
import { FALLBACK_CATEGORIES, toItem, type CategoryFilter, type CategoryItem } from "@/components/CategorySection";

/*
 * A rotary dial on the ring around the logo bubble on the bubbles page, like an
 * old telephone: icons in sunken finger holes spaced evenly all the way round the ring. Drag the
 * ring (or scroll over it, or Tab to an icon) to roll it; it snaps to the
 * nearest icon, and the icons on the lower half roll below the screen.
 * Search opens a pill above the logo bubble and filters games by title;
 * Genres opens a second, outer ring of genre icons that filters games by genre.
 */

interface Props {
  /** Radius of the logo bubble at the bottom of the screen. */
  counterR: number;
  /** Width of the dial ring around the logo bubble. */
  halo: number;
  /** Width of the bubble field, to keep the search pill on screen. */
  fieldWidth: number;
  onSearch?: (q: string) => void;
  /** Called with the genre picked on the genre ring, or null to show every game. */
  onGenre?: (filter: CategoryFilter | null, label: string) => void;
}

/** How far (px) past the genre ring's edge the pointer may go before the ring closes. */
const LEAVE_SLACK = 12;

/** Genres for the ring: no "All games" (picking a genre again clears it) and one hole per label. */
const dedupe = (list: CategoryItem[]) =>
  list.filter((g, i) => g.filter && list.findIndex((o) => o.label === g.label) === i);

const UserIcon = () => (
  <svg className="w-[34%] h-[34%]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
  </svg>
);
const SearchIcon = () => (
  <svg className="w-[34%] h-[34%]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);

const HomeIcon = () => (
  <svg className="w-[34%] h-[34%]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 11l9-7 9 7M5 10v10h5v-6h4v6h5V10" />
  </svg>
);
const InfoIcon = () => (
  <svg className="w-[34%] h-[34%]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
    <circle cx="12" cy="12" r="9" strokeWidth={2} />
    <path strokeLinecap="round" strokeWidth={2} d="M12 11v5M12 8h.01" />
  </svg>
);
const CodeIcon = () => (
  <svg className="w-[34%] h-[34%]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14" />
  </svg>
);
const MailIcon = () => (
  <svg className="w-[34%] h-[34%]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
    <rect x="3" y="5" width="18" height="14" rx="2" strokeWidth={2} />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7l9 6 9-6" />
  </svg>
);

const BlogIcon = () => (
  <svg className="w-[34%] h-[34%]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 4h11l3 3v13H5zM8 9h8M8 13h8M8 17h5" />
  </svg>
);
const BriefcaseIcon = () => (
  <svg className="w-[34%] h-[34%]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
    <rect x="3" y="7" width="18" height="13" rx="2" strokeWidth={2} />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2M3 13h18" />
  </svg>
);

const ShieldIcon = () => (
  <svg className="w-[34%] h-[34%]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" />
  </svg>
);
const TermsIcon = () => (
  <svg className="w-[34%] h-[34%]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6" />
  </svg>
);

const GenresIcon = () => (
  <svg className="w-[34%] h-[34%]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
    <rect x="4" y="4" width="7" height="7" rx="1.5" strokeWidth={2} />
    <rect x="13" y="4" width="7" height="7" rx="3.5" strokeWidth={2} />
    <rect x="4" y="13" width="7" height="7" rx="3.5" strokeWidth={2} />
    <rect x="13" y="13" width="7" height="7" rx="1.5" strokeWidth={2} />
  </svg>
);

type Slot = { key: string; label: string; Icon: () => ReactNode; href?: string };

/** Dial icons that open a pop-up over the logo bubble instead of going to a page, with its title and contents. */
const PANELS = {
  about: { title: "About Mazaa Games", Panel: AboutPanel },
  contact: { title: "Contact", Panel: ContactPanel },
  terms: { title: "Terms of Service", Panel: TermsPanel },
  privacy: { title: "Privacy Policy", Panel: PrivacyPanel },
  careers: { title: "Careers", Panel: CareersPanel },
  blog: { title: "Blog", Panel: BlogPanel },
  devs: { title: "For developers", Panel: DevelopersPanel },
} as const;
type PopupKey = "profile" | keyof typeof PANELS;
const isPanel = (k: string): k is keyof typeof PANELS => k in PANELS;

/** The dial's icons, clockwise from the top; the first few face up at the start. */
const SLOTS: Slot[] = [
  { key: "home", label: "All games", Icon: HomeIcon, href: "/games" },
  { key: "search", label: "Search", Icon: SearchIcon },
  { key: "genres", label: "Genres", Icon: GenresIcon },
  { key: "contact", label: "Contact", Icon: MailIcon },
  { key: "terms", label: "Terms", Icon: TermsIcon },
  { key: "privacy", label: "Privacy", Icon: ShieldIcon },
  { key: "careers", label: "Careers", Icon: BriefcaseIcon },
  { key: "blog", label: "Blog", Icon: BlogIcon },
  { key: "about", label: "About", Icon: InfoIcon },
  { key: "devs", label: "Devs", Icon: CodeIcon },
  { key: "profile", label: "Profile", Icon: UserIcon },
];

export default function BubbleActions({ counterR, halo, fieldWidth, onSearch, onGenre }: Props) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [genresOpen, setGenresOpen] = useState(false);
  const [genres, setGenres] = useState<CategoryItem[]>(() => dedupe(FALLBACK_CATEGORIES));
  const [genre, setGenre] = useState("");
  /** Which pop-up is open over the logo bubble, if any. */
  const [popup, setPopup] = useState<PopupKey | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  // Genres come from the admin's Categories; the built-in list stands in until there are some.
  useEffect(() => {
    api
      .getCategories()
      .then((cats) => cats.length && setGenres(dedupe(cats.map(toItem))))
      .catch(() => {});
  }, []);

  // Escape folds the genre ring away.
  useEffect(() => {
    if (!genresOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setGenresOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [genresOpen]);

  // Both rings share one centre: the logo bubble's.
  const centreBottom = -counterR * 0.15;
  const R = counterR + halo;
  const genreOuter = R + halo;

  // A press outside the genre ring, or the mouse wandering off it, folds it away too.
  // Not while a button is held (dragging the ring may carry the pointer past its edge).
  useEffect(() => {
    if (!genresOpen) return;
    const outside = (e: PointerEvent) => {
      const x = e.clientX - window.innerWidth / 2;
      const y = e.clientY - (window.innerHeight - centreBottom);
      return Math.hypot(x, y) > genreOuter + LEAVE_SLACK;
    };
    let entered = false;
    const onDown = (e: PointerEvent) => outside(e) && setGenresOpen(false);
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.buttons) return;
      if (!outside(e)) entered = true;
      // Only once the mouse has been over the ring: opening it from the keyboard leaves the mouse anywhere.
      else if (entered) setGenresOpen(false);
    };
    window.addEventListener("pointerdown", onDown, true);
    window.addEventListener("pointermove", onMove);
    return () => {
      window.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("pointermove", onMove);
    };
  }, [genresOpen, centreBottom, genreOuter]);

  const change = (v: string) => {
    setQ(v);
    onSearch?.(v);
  };
  const close = () => {
    change("");
    setOpen(false);
  };
  const closePopup = useCallback(() => setPopup(null), []);
  // One pop-up at a time, and none with search or the genre ring open.
  const togglePopup = (p: PopupKey) => {
    if (popup === p) return setPopup(null);
    if (open) close();
    setGenresOpen(false);
    setPopup(p);
  };
  // Picking the chosen genre again shows every game.
  const pickGenre = (g: CategoryItem) => {
    const next = genre === g.label ? null : g;
    setGenre(next?.label ?? "");
    onGenre?.(next?.filter ?? null, next?.label ?? "");
  };

  const genreRingR = R + halo / 2;
  // Fit the ring's width, and when there are many genres also the space each one gets
  // round the ring, so the holes never overlap on a small screen.
  const genreArc = (2 * Math.PI * genreRingR) / Math.max(1, genres.length);
  const genreSize = Math.max(26, Math.min(halo * 0.86, 72, genreArc * 0.92));
  // Few genres sit side by side over the top like a phone dial's holes; many go all the way round.
  const genreStep = Math.min(360 / genres.length, ((genreSize * 1.3) / genreRingR) * (180 / Math.PI));

  const items: DialItem[] = SLOTS.map(({ key, label, Icon, href }) => {
    if (key === "search")
      return {
        key, label, icon: <Icon />, title: "Search games", active: open || !!q, expanded: open,
        onClick: () => {
          if (open) return close();
          setPopup(null);
          setOpen(true);
        },
      };
    if (key === "genres")
      return { key, label, icon: <Icon />, title: "Browse genres", active: genresOpen || !!genre, expanded: genresOpen, onClick: () => {
        setPopup(null);
        setGenresOpen((o) => !o);
      } };
    if (key === "profile")
      return {
        key,
        label: user ? "Profile" : "Sign in",
        icon: <Icon />,
        title: user ? `Profile (${user.username})` : "Sign in",
        active: popup === "profile",
        expanded: popup === "profile",
        onClick: () => {
          togglePopup("profile");
        },
      };
    if (isPanel(key))
      return { key, label, icon: <Icon />, title: PANELS[key].title, active: popup === key, expanded: popup === key, onClick: () => togglePopup(key) };
    return { key, label, icon: <Icon />, href };
  });

  const genreItems: DialItem[] = genres.map((g) => ({
    key: g.label,
    label: g.label.replace(/ Games$/, ""),
    title: g.label,
    icon: <Icon icon={g.icon} aria-hidden />,
    active: genre === g.label,
    onClick: () => pickGenre(g),
  }));

  return (
    <>
      {/* The genre ring spins a quarter-turn into place as it grows out from behind the dial,
          then its icons pop out in a wave from the middle; closing plays it backwards.
          With reduced motion, Motion skips the spin and scale and only fades it. */}
      <MotionConfig reducedMotion="user">
        <AnimatePresence>
          {genresOpen && (
            <RotaryDial
              key="genres"
              items={genreItems}
              innerR={R}
              outerR={genreOuter}
              centreBottom={centreBottom}
              step={genreStep}
              initialRot={-Math.floor((genres.length - 1) / 2) * genreStep}
              className="is-genres"
              ariaLabel="Genres"
              popIn
              motionProps={{
                // starts exactly the size of the dial it hides behind, a quarter-turn back
                initial: { scale: R / genreOuter, rotate: -90, opacity: 0 },
                animate: {
                  scale: 1, rotate: 0, opacity: 1,
                  transition: { type: "spring", stiffness: 170, damping: 19, opacity: { duration: 0.18 } },
                },
                // once the icons have sunk back in
                exit: { scale: R / genreOuter, rotate: -90, opacity: 0, transition: { duration: 0.28, ease: [0.5, 0, 0.75, 0], delay: 0.12 } },
              }}
            />
          )}
        </AnimatePresence>
      </MotionConfig>
      <RotaryDial
        items={items}
        innerR={counterR}
        outerR={R}
        centreBottom={centreBottom}
        storageKey="mazaa.dialRotation"
        ariaLabel="Site menu"
      />

      {/* One pop-up at a time; AnimatePresence lets one close before the next one opens. */}
      <AnimatePresence mode="wait">
        {popup && (
          <DialPopup
            key={popup}
            bottom={counterR * 0.85 + halo + 16}
            fieldWidth={fieldWidth}
            title={isPanel(popup) ? PANELS[popup].title : user ? "Profile" : "Sign in"}
            onClose={closePopup}
          >
            {popup === "profile" ? <ProfilePanel onClose={closePopup} /> : <PopupPanel k={popup} />}
          </DialPopup>
        )}
      </AnimatePresence>

      {open && (
        <div
          className="bubble-search fixed left-1/2"
          style={{ bottom: counterR * 0.85 + halo + 16, width: Math.min(360, (fieldWidth || 1280) - 32), transform: "translateX(-50%)" }}
        >
          <SearchIcon />
          <input
            ref={inputRef}
            type="text"
            value={q}
            onChange={(e) => change(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && close()}
            placeholder="Search games…"
            aria-label="Search games"
          />
          <button type="button" onClick={close} aria-label="Close search" className="cursor-pointer">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}
    </>
  );
}

/** The contents of an info pop-up (About, Contact, Terms, …). */
function PopupPanel({ k }: { k: keyof typeof PANELS }) {
  const { Panel } = PANELS[k];
  return <Panel />;
}
