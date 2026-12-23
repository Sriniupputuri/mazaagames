import GameCard from "./GameCard";
import { Game } from "@mazaa/shared/types";

interface GameGridProps {
  games: Game[];
  loading?: boolean;
  /** Every tile the same size, in plain rows. Otherwise tiles are sized by popularity. */
  uniform?: boolean;
  activeLabel?: string;
}

// Only the single most-played game is large and the single 2nd-most-played
// game is medium — everyone else is regular size, regardless of raw play count.
function rankSizes(games: Game[]): Map<string, 1 | 2 | 3> {
  const sizeByKey = new Map<string, 1 | 2 | 3>();
  [...games]
    .sort((a, b) => (b.plays ?? 0) - (a.plays ?? 0))
    .forEach((g, i) => {
      sizeByKey.set(g._id ?? g.slug, i === 0 ? 3 : i === 1 ? 2 : 1);
    });
  return sizeByKey;
}

function spanClass(size: 1 | 2 | 3): string {
  switch (size) {
    case 3: return "col-span-3 row-span-3";
    case 2: return "col-span-2 row-span-2";
    default: return "col-span-1 row-span-1";
  }
}

/** About one row on a desktop: these pictures load first */
const IN_VIEW = 6;

const SKELETONS: Array<1 | 2 | 3> = [
  3, 1, 1, 2, 2, 1, 1, 3, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1,
];

function SkeletonCard({ size }: { size: 1 | 2 | 3 }) {
  return (
    <div
      className={`aspect-square rounded-2xl animate-pulse ${spanClass(size)}`}
      style={{ background: "rgba(0,0,0,0.2)" }}
    />
  );
}


// Fills the page width: 8 games a row on a desktop, 3 on a phone.
const UNIFORM_GRID =
  "grid gap-2 sm:gap-3 lg:gap-4 grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-8";

export default function GameGrid({
  games,
  loading = false,
  uniform = false,
  activeLabel,
}: GameGridProps) {
  const gridClass = uniform ? UNIFORM_GRID : "game-grid";

  if (loading) {
    return (
      <div className={gridClass}>
        {SKELETONS.map((s, i) => (
          <SkeletonCard key={i} size={uniform ? 1 : s} />
        ))}
      </div>
    );
  }

  if (!activeLabel && games.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <span className="text-6xl">🔍</span>
        <p className="text-xl font-bold text-white drop-shadow">No games found</p>
        <p className="text-white/70 font-medium">Try a different search or category</p>
      </div>
    );
  }

  const labelCell = activeLabel ? (
    <div
      className="col-span-2 min-h-16 rounded-2xl flex items-center justify-center"
      style={{
        background: "rgba(255,255,255,0.92)",
        boxShadow: "0 4px 24px rgba(0,0,0,0.10)",
      }}
    >
      <span
        className="font-extrabold text-center px-4 leading-tight"
        style={{
          color: "#160042",
          fontSize: "clamp(0.625rem, 1.2vw, 1rem)",
        }}
      >
        {activeLabel}
      </span>
    </div>
  ) : null;

  if (games.length === 0) {
    return (
      <div className={gridClass}>
        {labelCell}
        <div className="col-span-full flex flex-col items-center justify-center py-20 gap-4">
          <span className="text-6xl">🔍</span>
          <p className="text-xl font-bold text-white drop-shadow">No games found</p>
          <p className="text-white/70 font-medium">Try a different category</p>
        </div>
      </div>
    );
  }

  const sizeByKey = uniform ? null : rankSizes(games);

  return (
    <div className={gridClass}>
      {labelCell}
      {games.map((game, i) => {
        const size = sizeByKey?.get(game._id ?? game.slug) ?? 1;
        return (
          <div key={game._id ?? game.slug} className={`aspect-square ${spanClass(size)}`}>
            <GameCard game={game} size={uniform ? 3 : size} eager={i < IN_VIEW} />
          </div>
        );
      })}
    </div>
  );
}
