"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Icon } from "@iconify/react";
import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import GamePlayer from "@/components/GamePlayer";
import Footer from "@/components/Footer";
import AdSlot from "@/components/AdSlot";
import GameInfoPanel from "@/components/GameInfoPanel";
import { api } from "@mazaa/shared/lib/api";
import { Game } from "@mazaa/shared/types";
import { useAuth } from "@mazaa/shared/contexts/AuthContext";

/*
 * Game page: a slim top bar, then the player with an "Up next" column beside it
 * (desktop) or below it (phone), the game's details panel, and a grid of more games.
 * One accent colour (logo orange) on dark, quiet surfaces, so the game stays the focus.
 */

const ACCENT = "#ff9800";

/** A game played in this browser: its slug and when (ms). Kept in localStorage, never sent anywhere. */
interface RecentEntry { slug: string; at: number }
const RECENT_KEY = "mg_recent_games";
const RECENT_MAX = 30;

function readLocalRecent(): RecentEntry[] {
  try {
    const list = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(list) ? list.filter((r) => typeof r?.slug === "string" && typeof r?.at === "number") : [];
  } catch {
    return [];
  }
}

function writeLocalRecent(list: RecentEntry[]) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, RECENT_MAX)));
  } catch {
    // storage full or blocked (private mode): just don't remember
  }
}

const capitalize = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

/** Where the "M" sits once pinned (px from the top-left corner) and how big it is. */
const M_EDGE = 16;
const mSize = () => (window.innerWidth >= 640 ? 80 : 64);

/** The full logo's box on screen, as an offset + scale from the pinned M's spot. */
interface FromBox { x: number; y: number; scale: number }

/**
 * The pinned "M". When the full-name logo scrolls away, the M flies out of it
 * (from the full logo's place and height) into the top-left corner. Scrolling
 * back up flies it back into the header, following the header's LIVE position
 * every frame, so it lands exactly on the full logo even while the page is still
 * moving (phones keep scrolling after the finger lifts). Then it hands over.
 */
function ScrollLogoM({ pinned, headerBox, onBack }: {
  pinned: boolean;
  /** Where the full logo is right now (null if not on the page). */
  headerBox: () => FromBox | null;
  /** The M is back in the header: show the full logo again. */
  onBack: () => void;
}) {
  const reduce = useReducedMotion();
  const [size, setSize] = useState(80);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const scale = useMotionValue(1);
  const opacity = useMotionValue(0);
  const out = useRef(false); // the M is (or is flying) out of the header

  useEffect(() => {
    const update = () => setSize(mSize());
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  useEffect(() => {
    if (pinned) {
      // Fly out: start on the full logo, spring into the corner.
      out.current = true;
      const f = headerBox();
      if (reduce || !f) {
        x.set(0); y.set(0); scale.set(1);
        const c = animate(opacity, 1, { duration: 0.15 });
        return () => c.stop();
      }
      x.set(f.x); y.set(f.y); scale.set(f.scale); opacity.set(1);
      const spring = { type: "spring", stiffness: 260, damping: 26, mass: 0.9 } as const;
      const cs = [animate(x, 0, spring), animate(y, 0, spring), animate(scale, 1, spring)];
      return () => cs.forEach((c) => c.stop());
    }

    if (!out.current) return;
    // Fly back: chase the header's live position until the M sits on it.
    const land = () => { out.current = false; opacity.set(0); onBack(); };
    if (reduce) {
      const c = animate(opacity, 0, { duration: 0.15, onComplete: land });
      return () => c.stop();
    }
    let raf = 0;
    let last = performance.now();
    const started = last;
    const step = (now: number) => {
      const f = headerBox();
      if (!f) return land();
      // Ease toward the target; frame-rate independent (same feel at 60 or 120 Hz)
      const k = 1 - Math.pow(0.8, (now - last) / 16.67);
      last = now;
      const dx = f.x - x.get(), dy = f.y - y.get(), ds = f.scale - scale.get();
      x.set(x.get() + dx * k); y.set(y.get() + dy * k); scale.set(scale.get() + ds * k);
      const close = Math.abs(dx) < 0.75 && Math.abs(dy) < 0.75 && Math.abs(ds) < 0.01;
      if (close || now - started > 1500) { x.set(f.x); y.set(f.y); scale.set(f.scale); land(); }
      else raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [pinned, reduce, headerBox, onBack, x, y, scale, opacity]);

  return (
    <motion.div
      className="fixed z-50"
      aria-hidden={!pinned}
      style={{
        top: M_EDGE, left: M_EDGE, width: size, height: size, transformOrigin: "0 0",
        x, y, scale, opacity,
        // Only clickable while pinned; otherwise it's invisible and out of the way
        pointerEvents: pinned ? "auto" : "none",
      }}
    >
      <Link
        href="/"
        aria-label="Mazaa Games home"
        tabIndex={pinned ? 0 : -1}
        className="block w-full h-full rounded-xl transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2"
        // A soft shadow keeps the logo readable over the game and pictures, without a box behind it
        style={{ filter: "drop-shadow(0 4px 10px rgba(0,0,0,0.45))" }}
      >
        {/* Animated "M" logo, no background (always in the page, so it's loaded before it's needed) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/mazaa-games-logo.gif" alt="" width={800} height={800} className="w-full h-full" />
      </Link>
    </motion.div>
  );
}

/** Top bar: brand on the left, the way back and the account on the right. */
function TopBar() {
  const { user } = useAuth();
  const logoRef = useRef<HTMLAnchorElement>(null);
  const [pinned, setPinned] = useState(false);
  // Only one logo at a time: the full logo hides the moment the M flies out, and
  // comes back only once the M has flown all the way back onto it.
  const [mAway, setMAway] = useState(true);
  const showFull = !pinned && mAway;

  // Where the full logo is right now. The M part is the square at its left, as tall as the logo.
  const headerBox = useCallback((): FromBox | null => {
    const el = logoRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left - M_EDGE, y: r.top - M_EDGE, scale: r.height / mSize() };
  }, []);
  const onBack = useCallback(() => setMAway(true), []);

  // The M takes over once less than half of the full logo is still on screen.
  useEffect(() => {
    const el = logoRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        const isOut = entry.intersectionRatio < 0.5;
        setPinned(isOut);
        if (isOut) setMAway(false);
      },
      { threshold: [0, 0.5, 1] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <header className="flex items-center gap-2 sm:gap-3 py-3 sm:py-4">
      <ScrollLogoM pinned={pinned} headerBox={headerBox} onBack={onBack} />
      <Link ref={logoRef} href="/" className="flex items-center gap-2.5 shrink-0 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4" aria-label="Mazaa Games home">
        {/* Full-name animated logo (1500×500, so 3:1). Hidden while the M is out, so it looks like one logo turning into the other. */}
        <Image
          src="/brand/mazaa-games-full-logo.gif"
          alt="Mazaa Games"
          width={1500}
          height={500}
          unoptimized
          preload
          className="h-14 min-[400px]:h-16 sm:h-20 lg:h-24 w-auto"
          // Swapped instantly (no fade): the M is exactly on top of it at that moment
          style={{ opacity: showFull ? 1 : 0 }}
        />
      </Link>
      <nav className="ml-auto flex items-center gap-2">
        <Link
          href="/"
          aria-label="All games"
          className="inline-flex items-center justify-center gap-1.5 h-11 w-11 sm:w-auto sm:px-4 rounded-full text-sm font-bold text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          style={{ border: "1px solid rgba(255,255,255,0.12)" }}
        >
          <Icon icon="lucide:layout-grid" width={18} aria-hidden />
          {/* Icon only on phones, so the bar fits next to the logo */}
          <span className="hidden sm:inline">All games</span>
        </Link>
        <Link
          href={user ? "/profile" : "/login"}
          title={user ? user.username : "Sign in"}
          className="inline-flex items-center justify-center w-11 h-11 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          style={{ border: "1px solid rgba(255,255,255,0.12)" }}
        >
          <Icon icon="lucide:user-round" width={18} aria-hidden />
          <span className="sr-only">{user ? "Your profile" : "Sign in"}</span>
        </Link>
      </nav>
    </header>
  );
}

/** A picture in the "Up next" grid: just the game's image (its name is the tooltip and the link label). */
function UpNextItem({ game }: { game: Game }) {
  return (
    <Link
      href={`/games/${game.slug}`}
      title={game.title}
      aria-label={game.title}
      className="group relative block aspect-square rounded-xl overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2"
      style={{ border: "1px solid rgba(255,255,255,0.08)" }}
    >
      <Image src={game.thumbnail} alt="" fill unoptimized className="object-cover transition-transform duration-300 group-hover:scale-105" />
    </Link>
  );
}

/** A tile in the "More games" grid: picture with the title always visible under it. */
function GameTile({ game }: { game: Game }) {
  return (
    <Link href={`/games/${game.slug}`} className="group block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2">
      <div className="relative aspect-square rounded-xl overflow-hidden" style={{ border: "1px solid rgba(255,255,255,0.08)" }}>
        <Image src={game.thumbnail} alt="" fill unoptimized className="object-cover transition-transform duration-300 group-hover:scale-105" />
      </div>
      <p className="mt-2 text-sm font-bold text-white/90 group-hover:text-white truncate">{game.title}</p>
      <p className="text-xs font-semibold text-white/45 truncate">{capitalize(game.category)}</p>
    </Link>
  );
}

function AdLabel() {
  return (
    <p className="mt-1.5 text-center text-[10px] font-bold tracking-[0.2em] uppercase text-white/35">Advertisement</p>
  );
}

/** Placeholder shapes while the game loads (instead of a spinner on an empty page). */
function PageSkeleton() {
  const block = "rounded-2xl animate-pulse";
  const bg = { background: "rgba(255,255,255,0.06)" };
  return (
    <div className="w-full min-w-0 max-w-screen-2xl mx-auto px-3 sm:px-4 md:px-8 xl:px-12" aria-busy="true" aria-label="Loading game">
      {/* Same height as the top bar (logo + its padding) */}
      <div className="h-20 min-[400px]:h-[88px] sm:h-28 lg:h-32" />
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_340px] gap-6">
        <div className="space-y-6">
          <div className={`${block} aspect-video`} style={bg} />
          <div className={`${block} h-48`} style={bg} />
        </div>
        <div className="hidden lg:block space-y-3">
          <div className={`${block} h-[250px]`} style={bg} />
          {Array.from({ length: 5 }, (_, i) => <div key={i} className={`${block} h-20`} style={bg} />)}
        </div>
      </div>
    </div>
  );
}

export default function GamePage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [game, setGame] = useState<Game | null>(null);
  const [related, setRelated] = useState<Game[]>([]);
  const [localRecent, setLocalRecent] = useState<RecentEntry[]>([]);
  const [serverRecent, setServerRecent] = useState<RecentEntry[]>([]);
  const playRecorded = useRef(false);

  useEffect(() => {
    if (!slug) return;
    playRecorded.current = false;

    // The game, then every other game: same category first, the rest after,
    // so "Up next" and "More games" are never empty with a small catalog.
    Promise.all([api.getGameBySlug(slug), api.getGames().catch(() => [] as Game[])])
      .then(([g, all]) => {
        setGame(g);
        document.title = `${g.title} – Play Free | Mazaa Games`;
        const others = all.filter((r) => r.slug !== slug);
        const same = others.filter((r) => r.category === g.category);
        const rest = others.filter((r) => r.category !== g.category).sort((a, b) => (b.plays ?? 0) - (a.plays ?? 0));
        setRelated([...same, ...rest]);
        // Remember this game as played in this browser (shown in "Recently played")
        setLocalRecent(readLocalRecent().filter((r) => r.slug !== slug));
        writeLocalRecent([{ slug, at: Date.now() }, ...readLocalRecent().filter((r) => r.slug !== slug)]);
      })
      .catch(() => router.push("/"));
  }, [slug, router]);

  // Signed in: the account's play history too, so games played on other devices show up.
  useEffect(() => {
    if (!user) return;
    api
      .getProfile()
      .then((p) =>
        setServerRecent(
          (p.playHistory ?? []).flatMap((h) =>
            h.game && typeof h.game === "object" ? [{ slug: h.game.slug, at: new Date(h.playedAt).getTime() }] : [],
          ),
        ),
      )
      .catch(() => {});
  }, [user, slug]);

  useEffect(() => {
    if (game?._id && user && !playRecorded.current) {
      playRecorded.current = true;
      api.recordPlay(game._id).catch(() => {});
    }
  }, [game, user]);

  // Still loading: no game yet, or the one shown is the previous page's (moving between games).
  if (!game || game.slug !== slug) return <PageSkeleton />;

  // Right side: related games (same category first, then the most played).
  const side = related.slice(0, 6);

  // Bottom: recently played games, from this browser's history plus the account's,
  // newest first, without this game, and only games that are still live. A new
  // visitor has none yet, so the bottom shows "More games" (the other games) instead.
  const playedAt = new Map<string, number>();
  for (const r of [...localRecent, ...(user ? serverRecent : [])]) {
    if (r.slug !== slug && r.at > (playedAt.get(r.slug) ?? 0)) playedAt.set(r.slug, r.at);
  }
  const recent = related
    .filter((g) => playedAt.has(g.slug))
    .sort((a, b) => playedAt.get(b.slug)! - playedAt.get(a.slug)!)
    .slice(0, 18);
  const bottom = recent.length ? recent : related.slice(6, 36);
  const bottomTitle = recent.length ? "Recently played games" : "More games";

  return (
    <>
      {/* w-full: the body is a flex column, so without it this box sizes to its content
          and can grow wider than a phone screen (sideways scrolling). */}
      <div className="w-full min-w-0 max-w-screen-2xl mx-auto px-3 sm:px-4 md:px-8 xl:px-12 pb-12 overflow-x-clip">
        <TopBar />

        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_340px] lg:gap-6 lg:items-start">
          {/* Main column: player, ad, about */}
          <main className="min-w-0 space-y-4 sm:space-y-6">
            <GamePlayer game={game} />

            <div>
              <AdSlot slot="0000000001" height={90} placeholderLabel="728 × 90" />
              <AdLabel />
            </div>

            <GameInfoPanel game={game} />
          </main>

          {/* Side column: ad + related games (below the main column on phones and tablets) */}
          <aside className="mt-8 lg:mt-0 space-y-6 lg:sticky lg:top-4">
            <div className="hidden lg:block">
              <AdSlot slot="0000000002" height={250} placeholderLabel="300 × 250" />
              <AdLabel />
            </div>

            {side.length > 0 && (
              <section aria-labelledby="side-games">
                <h2 id="side-games" className="pb-3 text-sm font-extrabold uppercase tracking-wider text-white/60">
                  Related games
                </h2>
                <div className="grid gap-2 sm:gap-2.5 grid-cols-3 sm:grid-cols-6 lg:grid-cols-2">
                  {side.map((g) => <UpNextItem key={g._id ?? g.slug} game={g} />)}
                </div>
              </section>
            )}
          </aside>
        </div>

        {bottom.length > 0 && (
          <section className="mt-10" aria-labelledby="bottom-games">
            <div className="flex items-end justify-between mb-4">
              <h2 id="bottom-games" className="text-lg sm:text-xl font-black text-white tracking-tight">{bottomTitle}</h2>
              <Link href="/" className="text-sm font-bold hover:underline" style={{ color: ACCENT }}>
                See all
              </Link>
            </div>
            <div className="grid gap-3 sm:gap-4 grid-cols-2 min-[480px]:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {bottom.map((g) => <GameTile key={g._id ?? g.slug} game={g} />)}
            </div>
          </section>
        )}
      </div>

      <Footer
        onCategorySelect={(cat, label) => {
          if (!cat) router.push("/");
          else router.push(`/?category=${encodeURIComponent(cat)}&label=${encodeURIComponent(label)}`);
        }}
      />
    </>
  );
}
