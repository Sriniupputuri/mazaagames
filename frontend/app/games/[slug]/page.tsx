"use client";

import { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import GamesNavbar from "@/components/GamesNavbar";
import GenreNav from "@/components/GenreNav";
import GameCard from "@/components/GameCard";
import Carousel from "@/components/Carousel";
import { TILE, TILE_ROW, withGames } from "@/components/GenreRows";
import { useCategories, type CategoryFilter } from "@/components/CategorySection";
import GamePlayer from "@/components/GamePlayer";
import Footer from "@/components/Footer";
import AdSlot, { hasAd } from "@/components/AdSlot";
import GameInfoPanel from "@/components/GameInfoPanel";
import { api } from "@mazaa/shared/lib/api";
import { Game } from "@mazaa/shared/types";
import { useAuth } from "@mazaa/shared/contexts/AuthContext";

/*
 * Game page, in the same frame as the home page (navbar on top, genres on the left): the
 * player with a column of related games beside it, ads on the right, then the game's details
 * and a row of more games. Phones get all of it stacked, without the genre bar.
 */

// AdSense ad unit IDs (AdSense → Ads → By ad unit). No ads are shown until they're set.
const AD_SLOT_BANNER = process.env.NEXT_PUBLIC_ADSENSE_SLOT_GAME_BANNER;
const AD_SLOT_SIDE = process.env.NEXT_PUBLIC_ADSENSE_SLOT_GAME_SIDE;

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

/** The home page with a genre picked */
const genreUrl = (filter: CategoryFilter | null, label: string) =>
  filter ? `/?${new URLSearchParams({ [filter.type]: filter.value, label })}` : "/";

/** Games in the "Related" grid: fills whole rows of 3, 4 or 6 */
const RELATED = 12;

/** How many of the most-played games get a "Top" badge */
const TOP_COUNT = 3;

function TopBadge() {
  return (
    <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-[#ff9800] text-[#160042] text-[0.625rem] font-black uppercase pointer-events-none">
      Top
    </span>
  );
}

function AdLabel() {
  return (
    <p className="mt-1.5 text-center text-[0.625rem] font-bold tracking-[0.2em] uppercase text-white/35">Advertisement</p>
  );
}

/** Placeholder shapes while the game loads (instead of a spinner on an empty page). */
function PageSkeleton() {
  const block = "rounded-2xl animate-pulse bg-white/[0.06]";
  return (
    <div className="flex-1 min-w-0 px-3 sm:px-4 md:px-6 lg:px-8 pt-3 lg:pt-2 flex gap-4" aria-busy="true" aria-label="Loading game">
      <div className="flex-1 min-w-0 space-y-4">
        <div className="flex gap-3 2xl:gap-4">
          <div className={`${block} flex-1 aspect-video`} />
          <div className={`${block} hidden lg:block w-32 xl:w-36 min-[112.5rem]:w-44`} />
        </div>
        <div className={`${block} h-24`} />
      </div>
      {hasAd(AD_SLOT_SIDE) && (
        <div className="hidden 2xl:block w-[18.75rem] min-[112.5rem]:w-[21.25rem]">
          <div className={`${block} h-[15.625rem]`} />
        </div>
      )}
    </div>
  );
}

export default function GamePage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [game, setGame] = useState<Game | null>(null);
  const [allGames, setAllGames] = useState<Game[]>([]);
  const [related, setRelated] = useState<Game[]>([]);
  const [query, setQuery] = useState("");
  /** The game "Play Now" was pressed on */
  const [playing, setPlaying] = useState("");
  const { featured, regular } = useCategories();
  const genres = withGames([...featured, ...regular], allGames);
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
        setAllGames(all);
        document.title = `${g.title} – Play Free | Mazaa Games`;
        const others = all.filter((r) => r.slug !== slug);
        const same = others.filter((r) => r.category === g.category);
        const rest = others.filter((r) => r.category !== g.category).sort((a, b) => (b.plays ?? 0) - (a.plays ?? 0));
        setRelated([...same, ...rest]);
        setLocalRecent(readLocalRecent().filter((r) => r.slug !== slug));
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

  // Pressing "Play Now": remember the game in this browser (shown in "Recently played")
  const handlePlay = () => {
    setPlaying(slug);
    writeLocalRecent([{ slug, at: Date.now() }, ...readLocalRecent().filter((r) => r.slug !== slug)]);
  };

  // ...and in the account's history of signed-in players (GamePlayer counts the play itself)
  useEffect(() => {
    if (game?._id && playing === game.slug && user && !playRecorded.current) {
      playRecorded.current = true;
      api.recordPlay(game._id).catch(() => {});
    }
  }, [playing, game, user]);

  // Still loading: no game yet, or the one shown is the previous page's (moving between games).
  const ready = !!game && game.slug === slug;

  // Related games (same category first, then the most played): the closest ones under the player,
  // the next ones beside it. With a small catalog the column starts over with the closest.
  const closest = related.slice(0, RELATED);
  const side = [...related.slice(RELATED), ...closest].slice(0, 12);
  const top = [...allGames].filter((g) => g.plays > 0).sort((a, b) => b.plays - a.plays).slice(0, TOP_COUNT).map((g) => g.slug);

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
  const bottom = recent.length ? recent : related.slice(RELATED, RELATED + 30);
  const bottomTitle = recent.length ? "Recently played games" : "More games";

  return (
    <div className="w-full min-w-0 min-h-screen flex flex-col">
      <GamesNavbar
        query={query}
        onSearch={setQuery}
        games={allGames}
        genres={genres}
        onGenre={(filter, label) => router.push(genreUrl(filter, label))}
        onShowResults={() => router.push(`/?${new URLSearchParams({ search: query.trim() })}`)}
      />

      <div className="flex-1 flex">
        {/* Desktops only: on a phone the bar would take room from the game */}
        <div className="hidden lg:contents">
          <GenreNav items={genres} active={null} activeLabel="" onSelect={(filter, label) => router.push(genreUrl(filter, label))} />
        </div>

        {!ready ? (
          <PageSkeleton />
        ) : (
          <div className="flex-1 min-w-0 flex flex-col">
            <div className="px-3 sm:px-4 md:px-6 lg:px-8 pt-3 lg:pt-2 pb-8">
              <div className="flex gap-4">
                <main className="flex-1 min-w-0 space-y-4">
                  <div className="flex gap-3 2xl:gap-4">
                    <div className="flex-1 min-w-0">
                      <GamePlayer game={game} hottest={top[0] === slug} onPlay={handlePlay} />
                    </div>

                    {/* As tall as the player; scrolls on its own when there are more games */}
                    {side.length > 0 && (
                      <aside aria-label="Related games" className="hidden lg:block relative shrink-0 w-32 xl:w-36 min-[112.5rem]:w-44">
                        {/* The padding (undone by the negative inset) leaves room for a card's hover zoom and marks */}
                        <ul className="absolute -top-5 bottom-0 -left-2 -right-6 pt-5 pl-2 pr-6 space-y-3 overflow-y-auto [scrollbar-width:none]">
                          {side.map((g) => (
                            <li key={g._id ?? g.slug} className="relative aspect-[4/3]">
                              <GameCard game={g} size={2} />
                              {top.includes(g.slug) && <TopBadge />}
                            </li>
                          ))}
                        </ul>
                      </aside>
                    )}
                  </div>

                  {hasAd(AD_SLOT_BANNER) && (
                    <div>
                      <AdSlot gameId={game._id} slot={AD_SLOT_BANNER} height={90} />
                      <AdLabel />
                    </div>
                  )}

                  {closest.length > 0 && (
                    <section aria-labelledby="related-games">
                      <h2 id="related-games" className="pb-3 text-lg lg:text-xl font-extrabold text-white">Related</h2>
                      <ul className="grid gap-x-2 gap-y-3 sm:gap-x-3 lg:gap-x-4 lg:gap-y-4 grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
                        {closest.map((g) => (
                          <li key={g._id ?? g.slug} className="min-w-0"><GameCard game={g} size={3} caption /></li>
                        ))}
                      </ul>
                    </section>
                  )}

                  <div className="flex gap-4 items-start">
                    <div className="flex-1 min-w-0"><GameInfoPanel game={game} /></div>
                    {/* Too narrow for the ad column below: its ad goes here instead */}
                    {hasAd(AD_SLOT_SIDE) && (
                      <div className="hidden lg:block 2xl:hidden shrink-0 w-[18.75rem]">
                        <AdSlot gameId={game._id} slot={AD_SLOT_SIDE} height={250} />
                        <AdLabel />
                      </div>
                    )}
                  </div>

                  {bottom.length > 0 && (
                    <section className="pt-6" aria-labelledby="bottom-games">
                      <h2 id="bottom-games" className="text-lg lg:text-xl font-extrabold text-white">{bottomTitle}</h2>
                      <Carousel label={bottomTitle.toLowerCase()} count={bottom.length} className={`${TILE_ROW} 2xl:[--n:6]! 2xl:[--room:1rem]!`}>
                        {bottom.map((g) => (
                          <li key={g._id ?? g.slug} className={TILE}><GameCard game={g} size={3} /></li>
                        ))}
                      </Carousel>
                    </section>
                  )}
                </main>

                {/* Stays in place while the rest scrolls, until the footer. As tall as the screen below the
                    navbar: the second ad takes what the first one leaves. */}
                {hasAd(AD_SLOT_SIDE) && (
                  <aside
                    aria-label="Advertisements"
                    className="hidden 2xl:flex flex-col gap-4 sticky top-[5.5rem] self-start h-[calc(100dvh-6.5rem)] min-h-[34rem] shrink-0 w-[18.75rem] min-[112.5rem]:w-[21.25rem]"
                  >
                    <div>
                      <AdSlot gameId={game._id} slot={AD_SLOT_SIDE} height={250} />
                      <AdLabel />
                    </div>
                    <div className="flex-1 min-h-0 flex flex-col">
                      <div className="flex-1 min-h-0">
                        <AdSlot gameId={game._id} slot={AD_SLOT_SIDE} height="100%" />
                      </div>
                      <AdLabel />
                    </div>
                  </aside>
                )}
              </div>

            </div>

            <Footer
              wide
              games={allGames}
              onCategorySelect={(cat, label) => router.push(genreUrl(cat ? { type: "category", value: cat } : null, label))}
            />
          </div>
        )}
      </div>
    </div>
  );
}
