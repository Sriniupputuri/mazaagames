"use client";

import Link from "next/link";
import Image from "next/image";
import { Icon } from "@iconify/react";
import CenteredIcon from "@mazaa/shared/components/CenteredIcon";
import { genresWithGames, matches } from "./GenreRows";
import type { CategoryFilter, CategoryItem } from "./CategorySection";
import type { Game } from "@mazaa/shared/types";

/*
 * What opens under the search box: genres and the most-played games to start from, then the
 * matching games once something is typed. GamesNavbar opens and closes it.
 */

const MAX_GENRES = 8;
const TOP_GAMES = 5;
const MAX_RESULTS = 6;

const HEADING = "mt-4 mb-2 text-xs font-bold uppercase text-white/70";

interface Props {
  query: string;
  games: Game[];
  genres: CategoryItem[];
  onGenre: (filter: CategoryFilter | null, label: string) => void;
  /** Close the panel and show the results on the page */
  onShowAll: () => void;
}

function GameList({ games }: { games: Game[] }) {
  return (
    <ul className="space-y-1">
      {games.map((game) => (
        <li key={game._id ?? game.slug}>
          <Link
            href={`/games/${game.slug}`}
            className="flex items-center gap-4 p-1 -mx-1 rounded-2xl text-white hover:bg-white/10 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2"
          >
            <span className="relative shrink-0 w-24 h-14 lg:w-28 lg:h-16 rounded-xl overflow-hidden bg-white/10">
              <Image src={game.thumbnail} alt="" fill unoptimized sizes="7rem" className="object-cover" />
            </span>
            <span className="min-w-0 text-base lg:text-lg font-bold leading-tight line-clamp-2">{game.title}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function SearchPanel({ query, games, genres, onGenre, onShowAll }: Props) {
  const text = query.trim();
  const byPlays = [...games].sort((a, b) => (b.plays ?? 0) - (a.plays ?? 0));
  // The page's own search also looks at titles and tags
  const results = text ? byPlays.filter((g) => matches({ type: "tag", value: text }, g)) : [];

  return (
    <div
      // Keeps the cursor in the search box when something in here is clicked
      onMouseDown={(e) => e.preventDefault()}
      className="fixed top-14 inset-x-0 px-4 pt-2 pb-4 max-h-[calc(100dvh-3.5rem)] lg:absolute lg:top-full lg:inset-x-auto lg:left-0 lg:w-[30rem] lg:px-1 lg:pt-3 lg:max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain [scrollbar-width:none]"
    >
      {!text && (
        <ul aria-label="Genres" className="flex flex-wrap gap-2">
          {genresWithGames(genres, games).slice(0, MAX_GENRES).map(({ item }) => (
            <li key={item.label}>
              <button
                type="button"
                onClick={() => onGenre(item.filter, item.label)}
                className="flex items-center gap-2 h-11 pl-3 pr-4 rounded-full bg-white/10 border border-white/15 text-sm font-bold text-white hover:bg-white/20 transition-colors cursor-pointer focus-visible:outline-2"
              >
                <CenteredIcon icon={item.icon} className="w-6 h-6" aria-hidden />
                {item.label.replace(/ games$/i, "")}
              </button>
            </li>
          ))}
        </ul>
      )}

      {text && (
        <p role="status" className={`${HEADING} mt-1!`}>
          {results.length === 0 ? `No games found for “${text}”` : results.length === 1 ? "1 game" : `${results.length} games`}
        </p>
      )}
      <GameList games={results.slice(0, MAX_RESULTS)} />
      {results.length > MAX_RESULTS && (
        <button
          type="button"
          onClick={onShowAll}
          className="mt-3 flex items-center gap-1 h-11 px-5 rounded-full bg-white/10 border border-white/15 text-sm font-bold text-white hover:bg-white/20 transition-colors cursor-pointer focus-visible:outline-2"
        >
          Show all {results.length} games
          <Icon icon="lucide:chevron-right" className="w-4 h-4" aria-hidden />
        </button>
      )}

      {results.length === 0 && games.length > 0 && (
        <>
          <p className={HEADING}>Top games</p>
          <GameList games={byPlays.slice(0, TOP_GAMES)} />
        </>
      )}
    </div>
  );
}
