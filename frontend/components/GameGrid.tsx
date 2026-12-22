import GameCard from "./GameCard";
import LogoCardFixed from "./LogoCardFixed";
import { Game } from "@mazaa/shared/types";

interface GameGridProps {
  games: Game[];
  loading?: boolean;
  showLogo?: boolean;
  onSearch?: (q: string) => void;
  searchQuery?: string;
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

const SKELETONS: Array<"logo" | 1 | 2 | 3> = [
  "logo", 3, 1, 1, 2, 2, 1, 1, 3, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1,
];

function SkeletonCard({ size }: { size: 1 | 2 | 3 }) {
  return (
    <div
      className={`aspect-square rounded-2xl animate-pulse ${spanClass(size)}`}
      style={{ background: "rgba(0,0,0,0.2)" }}
    />
  );
}


export default function GameGrid({
  games,
  loading = false,
  showLogo = false,
  onSearch,
  searchQuery,
  activeLabel,
}: GameGridProps) {
  const sorted = loading ? [] : games;

  if (loading && !searchQuery) {
    return (
      <div className="game-grid">
        {SKELETONS.map((s, i) =>
          s === "logo" ? (
            showLogo ? (
              <div
                key="logo-skel"
                className="col-span-2 row-span-2 rounded-2xl animate-pulse"
                style={{ background: "rgba(0,0,0,0.25)", minHeight: "80px" }}
              />
            ) : null
          ) : (
            <SkeletonCard key={i} size={s} />
          )
        )}
      </div>
    );
  }

  if (!showLogo && games.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <span className="text-6xl">🔍</span>
        <p className="text-xl font-bold text-white drop-shadow">No games found</p>
        <p className="text-white/70 font-medium">Try a different search or category</p>
      </div>
    );
  }

  const logoCell = showLogo ? (
    <LogoCardFixed onSearch={onSearch} searchQuery={searchQuery} />
  ) : null;

  const labelCell = showLogo && activeLabel ? (
    <div
      className="col-span-5 row-span-2 rounded-2xl flex items-center justify-center"
      style={{
        background: "rgba(255,255,255,0.92)",
        boxShadow: "0 4px 24px rgba(0,0,0,0.10)",
      }}
    >
      <span
        className="font-extrabold text-center px-4 leading-tight"
        style={{
          color: "#160042",
          fontSize: "clamp(10px, 1.2vw, 16px)",
        }}
      >
        {activeLabel}
      </span>
    </div>
  ) : null;

  if (showLogo && games.length === 0) {
    return (
      <div className="game-grid">
        {logoCell}
        {labelCell}
        <div className="col-span-6 flex flex-col items-center justify-center py-20 gap-4">
          <span className="text-6xl">🔍</span>
          <p className="text-xl font-bold text-white drop-shadow">No games found</p>
          <p className="text-white/70 font-medium">Try a different search or category</p>
        </div>
      </div>
    );
  }

  const sizeByKey = rankSizes(sorted);

  return (
    <div className="game-grid">
      {logoCell}
      {labelCell}
      {sorted.map((game) => {
        const size = sizeByKey.get(game._id ?? game.slug) ?? 1;
        return (
          <div key={game._id ?? game.slug} className={`aspect-square ${spanClass(size)}`}>
            <GameCard game={game} size={size} />
          </div>
        );
      })}
    </div>
  );
}
