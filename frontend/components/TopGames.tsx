"use client";

import Carousel from "./Carousel";
import CenteredIcon from "@mazaa/shared/components/CenteredIcon";
import GameCard from "./GameCard";
import type { Game } from "@mazaa/shared/types";

/*
 * "Top 10 games": the most-played games in a row that scrolls sideways, each with its rank
 * as a big outlined number partly behind the card.
 */

const COUNT = 10;
/** About as many as fit across a desktop: their pictures load first */
const IN_VIEW = 5;

interface Props {
  games: Game[];
  loading?: boolean;
}

export default function TopGames({ games, loading = false }: Props) {
  const top = [...games].sort((a, b) => (b.plays ?? 0) - (a.plays ?? 0)).slice(0, COUNT);

  if (!loading && top.length === 0) return null;

  return (
    <section aria-labelledby="top-games" className="mb-6">
      <h2 id="top-games" className="flex items-center gap-2 text-lg lg:text-xl font-extrabold text-white">
        <CenteredIcon icon="fluent-emoji:trophy" className="w-6 h-6 lg:w-7 lg:h-7" aria-hidden />
        Top 10 games
      </h2>

      <Carousel label="top games" count={top.length} ordered className="gap-2 lg:gap-3">
          {loading
            ? Array.from({ length: COUNT }, (_, i) => (
                <li key={i} className="shrink-0 pl-14 lg:pl-20">
                  <div className="w-32 h-44 lg:w-44 lg:h-60 rounded-2xl animate-pulse bg-black/20" />
                </li>
              ))
            : top.map((game, i) => (
                <li key={game._id ?? game.slug} className="relative shrink-0 flex items-end">
                  <span className="sr-only">Number {i + 1}: </span>
                  <span
                    aria-hidden
                    className="-mr-4 lg:-mr-6 text-[9rem] lg:text-[13rem] font-black leading-[0.8] tracking-[-0.08em] text-transparent select-none pointer-events-none"
                    style={{ WebkitTextStroke: "0.125rem rgba(255,255,255,0.8)" }}
                  >
                    {i + 1}
                  </span>
                  <div className="relative w-32 h-44 lg:w-44 lg:h-60">
                    <GameCard game={game} size={3} eager={i < IN_VIEW} />
                  </div>
                </li>
              ))}
      </Carousel>
    </section>
  );
}
