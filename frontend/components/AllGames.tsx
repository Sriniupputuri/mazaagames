import Carousel from "./Carousel";
import GameCard from "./GameCard";
import { TILE, TILE_ROW } from "./GenreRows";
import type { Game } from "@mazaa/shared/types";

const PLACEHOLDERS = 8;

/** Every game, in a single row that scrolls sideways. */
export default function AllGames({ games, loading = false }: { games: Game[]; loading?: boolean }) {
  return (
    <section aria-labelledby="all-games">
      <h2 id="all-games" className="text-lg lg:text-xl font-extrabold text-white">All games</h2>
      <Carousel label="of all games" count={games.length} className={TILE_ROW}>
        {loading
          ? Array.from({ length: PLACEHOLDERS }, (_, i) => (
              <li key={i} className={`${TILE} rounded-2xl animate-pulse bg-black/20`} />
            ))
          : games.map((game) => (
              <li key={game._id ?? game.slug} className={TILE}>
                <GameCard game={game} size={3} />
              </li>
            ))}
      </Carousel>
    </section>
  );
}
