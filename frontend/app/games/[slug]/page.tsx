"use client";

import { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import GamePlayer from "@/components/GamePlayer";
import LogoCardFixed from "@/components/LogoCardFixed";
import Footer from "@/components/Footer";
import AdSlot from "@/components/AdSlot";
import GameInfoPanel from "@/components/GameInfoPanel";
import { api } from "@mazaa/shared/lib/api";
import { Game } from "@mazaa/shared/types";
import { useAuth } from "@mazaa/shared/contexts/AuthContext";

function Thumb({ game }: { game: Game }) {
  return (
    <Link
      href={`/games/${game.slug}`}
      className="block w-full aspect-square rounded-xl overflow-hidden relative group shrink-0"
    >
      <Image
        src={game.thumbnail}
        alt={game.title}
        fill
        unoptimized
        className="object-cover transition-transform duration-200 group-hover:scale-110"
      />
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex items-end"
        style={{ background: "linear-gradient(to top,rgba(0,0,0,0.8) 0%,transparent 60%)" }}
      >
        <p className="w-full px-1.5 pb-1.5 text-white text-[9px] font-bold leading-tight truncate">
          {game.title}
        </p>
      </div>
    </Link>
  );
}

export default function GamePage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [game, setGame]     = useState<Game | null>(null);
  const [related, setRelated] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const playRecorded = useRef(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    playRecorded.current = false;

    api
      .getGameBySlug(slug)
      .then((g) => {
        setGame(g);
        document.title = `${g.title} – Play Free | Mazaa Games`;
        return api
          .getGames({ category: g.category })
          .then((all) => setRelated(all.filter((r) => r.slug !== slug).slice(0, 20)))
          .catch(() => setRelated([]));
      })
      .catch(() => router.push("/"))
      .finally(() => setLoading(false));
  }, [slug, router]);

  useEffect(() => {
    if (game?._id && user && !playRecorded.current) {
      playRecorded.current = true;
      api.recordPlay(game._id).catch(() => {});
    }
  }, [game, user]);

  const others = related;

  if (loading || !game) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div
          className="w-12 h-12 rounded-full border-4 animate-spin"
          style={{ borderColor: "rgba(0,0,0,0.08)", borderTopColor: "#ff9800" }}
        />
      </div>
    );
  }

  // Single sequential pool — no duplicates across any section
  const leftGames  = others.slice(0, 6);
  const rightGames = others.slice(6, 12);   // 6 items; shown 2 at lg, 6 at xl+
  const moreGames  = others.slice(12, 42);

  return (
    <>
    <div className="px-4 md:px-10 lg:px-16 xl:px-20" style={{ minHeight: "100vh" }}>

      {/* ── Tablet horizontal strip (md only, 768–1023px) ─────────────── */}
      <div
        className="hidden md:flex lg:hidden items-center gap-2 py-2 overflow-x-auto"
        style={{ scrollbarWidth: "none" }}
      >
        <div className="shrink-0" style={{ width: 76, height: 76 }}>
          <LogoCardFixed />
        </div>
        {leftGames.map((g) => (
          <div key={g._id ?? g.slug} className="shrink-0" style={{ width: 76, height: 76 }}>
            <Thumb game={g} />
          </div>
        ))}
      </div>

      {/*
        Mobile : plain block — sidebars hidden, main + more-games stack full-width.
        lg+    : 3-col grid (116px | 1fr | 320px)
        Row 1  : left sidebar | game player + ad | right sidebar
        Row 2  : more games spanning ALL columns
      */}
      <div className="lg:grid lg:grid-cols-[116px_1fr_320px]">

        {/* Left sidebar — lg+ only, col 1, row 1 */}
        <aside
          className="hidden lg:flex flex-col items-center gap-2.5 pt-2 pb-2 pr-2 lg:col-start-1 lg:row-start-1"
          style={{ alignSelf: "start" }}
        >
          <div style={{ width: 96, height: 96 }}>
            <LogoCardFixed />
          </div>
          {leftGames.map((g, i) => (
            <div
              key={g._id ?? g.slug}
              style={{ width: 96, height: 96 }}
              className={i >= 5 ? "hidden 2xl:block" : i >= 4 ? "hidden xl:block" : ""}
            >
              <Thumb game={g} />
            </div>
          ))}
        </aside>

        {/* Center — game player + ad bar */}
        <main className="min-w-0 flex flex-col lg:col-start-2 lg:row-start-1">
          {/* Mobile back bar */}
          <div
            className="md:hidden flex items-center gap-2 px-3 py-2.5"
            style={{ background: "rgba(11,0,33,0.90)", borderBottom: "1px solid rgba(255,255,255,0.08)" }}
          >
            <Link href="/" className="flex items-center gap-1.5 text-white/70 hover:text-white text-sm font-bold">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Mazaa Games
            </Link>
            <span className="text-white/40 text-sm truncate">/ {game.title}</span>
          </div>

          <GamePlayer game={game} />

          {/* Leaderboard ad */}
          <div className="py-2.5 flex items-center gap-2">
            <AdSlot
              slot="0000000001"
              className="flex-1"
              height={90}
              placeholderLabel="728 × 90"
            />
            <p
              className="text-[9px] font-bold tracking-widest uppercase shrink-0"
              style={{ color: "rgba(255,255,255,0.35)", writingMode: "vertical-rl", transform: "rotate(180deg)" }}
            >
              Advertisement
            </p>
          </div>

          <GameInfoPanel game={game} />
        </main>

        {/* Right sidebar — lg+ only, col 3, row 1 */}
        <aside
          className="hidden lg:flex flex-col gap-3 pl-3 pt-2 pb-4 lg:col-start-3 lg:row-start-1"
          style={{ alignSelf: "start" }}
        >
          <AdSlot
            slot="0000000002"
            className="w-full shrink-0"
            height={200}
            placeholderLabel="300 × 200"
          />
          <p className="text-center text-[9px] font-bold tracking-widest uppercase" style={{ color: "rgba(255,255,255,0.35)" }}>
            Advertisement
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            {rightGames.map((g, i) => (
              <Link
                key={g._id ?? g.slug}
                href={`/games/${g.slug}`}
                className={`block aspect-square rounded-xl overflow-hidden relative group${i >= 2 ? " hidden xl:block" : ""}`}
              >
                <Image
                  src={g.thumbnail}
                  alt={g.title}
                  fill
                  unoptimized
                  className="object-cover transition-transform duration-200 group-hover:scale-110"
                />
                <div
                  className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity flex items-end"
                  style={{ background: "linear-gradient(to top,rgba(0,0,0,0.80) 0%,transparent 65%)" }}
                >
                  <p className="w-full px-1.5 pb-1.5 text-white text-[9px] font-bold leading-tight truncate">
                    {g.title}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </aside>

        {/* More games — row 2, spans all columns */}
        <div className="pb-6 pt-2 lg:col-span-full lg:row-start-2">
          <div
            className="grid gap-3"
            style={{ gridTemplateColumns: "repeat(auto-fill, minmax(116px, 1fr))" }}
          >
            {/* rightGames (6–11): visible here on mobile/tablet, hidden on lg+ where sidebar shows them */}
            {rightGames.map((g) => (
              <Link
                key={g._id ?? g.slug}
                href={`/games/${g.slug}`}
                className="block aspect-square rounded-xl overflow-hidden relative group lg:hidden"
              >
                <Image
                  src={g.thumbnail}
                  alt={g.title}
                  fill
                  unoptimized
                  className="object-cover transition-transform duration-200 group-hover:scale-110"
                />
                <div
                  className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity flex items-end"
                  style={{ background: "linear-gradient(to top,rgba(0,0,0,0.75) 0%,transparent 60%)" }}
                >
                  <p className="w-full px-1.5 pb-1.5 text-white text-[10px] font-bold leading-tight truncate">
                    {g.title}
                  </p>
                </div>
              </Link>
            ))}
            {moreGames.map((g) => (
              <Link
                key={g._id ?? g.slug}
                href={`/games/${g.slug}`}
                className="block aspect-square rounded-xl overflow-hidden relative group"
              >
                <Image
                  src={g.thumbnail}
                  alt={g.title}
                  fill
                  unoptimized
                  className="object-cover transition-transform duration-200 group-hover:scale-110"
                />
                <div
                  className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity flex items-end"
                  style={{ background: "linear-gradient(to top,rgba(0,0,0,0.75) 0%,transparent 60%)" }}
                >
                  <p className="w-full px-1.5 pb-1.5 text-white text-[10px] font-bold leading-tight truncate">
                    {g.title}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>

      </div>

    </div>
    <Footer
      onCategorySelect={(cat, label) => {
        if (!cat) {
          router.push("/games");
        } else {
          router.push(
            `/games?category=${encodeURIComponent(cat)}&label=${encodeURIComponent(label)}`
          );
        }
      }}
    />
    </>
  );
}
