"use client";

import { Icon } from "@iconify/react";
import CenteredIcon from "@mazaa/shared/components/CenteredIcon";
import GameCard from "./GameCard";
import { ROW_ROOM, useRowScroll } from "./useRowScroll";
import type { CategoryFilter, CategoryItem } from "./CategorySection";
import type { Game } from "@mazaa/shared/types";

/*
 * One section per genre: its name (opens the genre) and its games, most played first, in a
 * row that scrolls sideways. Genres without games are left out until they get some.
 */

/** Games shown in a row; the heading opens the full genre. */
const MAX_PER_ROW = 20;

/** A row of square tiles, --n of them fitting across, like GameGrid. The padding (undone by the
 * margin) leaves room for a tile's hover zoom, which the scroll box would cut off. */
export const TILE_ROW =
  "[--n:3] sm:[--n:4] md:[--n:5] lg:[--n:6] xl:[--n:7] 2xl:[--n:8] [--gap:0.5rem] sm:[--gap:0.75rem] lg:[--gap:1rem] gap-(--gap) -ml-3 pl-3";
export const TILE = "shrink-0 aspect-square w-[calc((100%-(var(--n)-1)*var(--gap))/var(--n))]";

interface Props {
  items: CategoryItem[];
  games: Game[];
  onSelect: (filter: CategoryFilter | null, label: string) => void;
}

/** Same rule as the API: a category matches exactly, a tag matches part of a tag or title. */
export function matches(filter: CategoryFilter, game: Game): boolean {
  if (filter.type === "category") return game.category === filter.value;
  const value = filter.value.toLowerCase();
  return game.title.toLowerCase().includes(value) || (game.tags ?? []).some((t) => t.toLowerCase().includes(value));
}

/** The genres that have games ("All Games" always stays), so visitors never open an empty one. */
export const withGames = (items: CategoryItem[], games: Game[]) =>
  items.filter(({ filter }) => !filter || games.some((g) => matches(filter, g)));

/** The genres that have games, each with its games, most played first. */
export function genresWithGames(items: CategoryItem[], games: Game[]) {
  const seen = new Set<string>();
  return items.flatMap((item) => {
    const { filter } = item;
    if (!filter) return []; // "All Games"
    // Two genres can point to the same games (Car and Racing): one row is enough
    const key = `${filter.type}:${filter.value.toLowerCase()}`;
    if (seen.has(key)) return [];
    seen.add(key);
    const own = games
      .filter((g) => matches(filter, g))
      .sort((a, b) => (b.plays ?? 0) - (a.plays ?? 0));
    return own.length ? [{ item, own }] : [];
  });
}

function GenreRow({ item, games, onOpen }: { item: CategoryItem; games: Game[]; onOpen: () => void }) {
  const { rowRef, canLeft, canRight, update, scroll } = useRowScroll<HTMLUListElement>(games.length);
  const arrow =
    "w-10 h-10 flex items-center justify-center rounded-full bg-white/10 border border-white/15 text-white transition-colors enabled:hover:bg-white/25 enabled:cursor-pointer disabled:opacity-35 focus-visible:outline-2";

  return (
    <section aria-label={item.label}>
      <div className="relative z-10 flex items-center justify-between min-h-10">
        <h2>
          <button
            type="button"
            onClick={onOpen}
            className="flex items-center gap-2 text-lg lg:text-xl font-extrabold text-white cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            <CenteredIcon icon={item.icon} className="shrink-0 w-6 h-6 lg:w-7 lg:h-7" aria-hidden />
            {item.label}
          </button>
        </h2>
        {/* Phones swipe instead */}
        {(canLeft || canRight) && (
          <div className="hidden lg:flex gap-2">
            <button type="button" aria-label={`Previous ${item.label}`} disabled={!canLeft} onClick={() => scroll(-1)} className={arrow}>
              <Icon icon="lucide:chevron-left" className="w-5 h-5" aria-hidden />
            </button>
            <button type="button" aria-label={`More ${item.label}`} disabled={!canRight} onClick={() => scroll(1)} className={arrow}>
              <Icon icon="lucide:chevron-right" className="w-5 h-5" aria-hidden />
            </button>
          </div>
        )}
      </div>

      <ul
        ref={rowRef}
        onScroll={update}
        className={`flex overflow-x-auto overflow-y-hidden [scrollbar-width:none] ${ROW_ROOM} ${TILE_ROW}`}
      >
        {games.map((game) => (
          <li key={game._id ?? game.slug} className={TILE}>
            <GameCard game={game} size={3} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function GenreRows({ items, games, onSelect }: Props) {
  const rows = genresWithGames(items, games);
  if (rows.length === 0) return null;

  return (
    <div className="space-y-4 mb-8">
      {rows.map(({ item, own }) => (
        <GenreRow key={item.label} item={item} games={own.slice(0, MAX_PER_ROW)} onOpen={() => onSelect(item.filter, item.label)} />
      ))}
    </div>
  );
}
