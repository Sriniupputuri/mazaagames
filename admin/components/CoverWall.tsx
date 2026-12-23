"use client";

import { useEffect, useState } from "react";
import { api } from "@mazaa/shared/lib/api";
import { Game } from "@mazaa/shared/types";

const COLUMNS = 11;

/** Decoration: the live games' covers in tilted columns that drift slowly up and down (see globals.css). */
export default function CoverWall() {
  const [covers, setCovers] = useState<string[]>([]);

  useEffect(() => {
    // Without the API there is simply no wall
    api.getGames()
      .then((all: Game[]) => setCovers(all.map((g) => g.thumbnail).filter(Boolean).slice(0, 21)))
      .catch(() => {});
  }, []);

  if (covers.length < 4) return null;

  return (
    <div className="cover-wall absolute inset-0 overflow-hidden pointer-events-none" aria-hidden>
      <div className="absolute left-1/2 top-1/2 w-max flex gap-4 sm:gap-5 -translate-x-1/2 -translate-y-1/2 -rotate-12">
        {Array.from({ length: COLUMNS }, (_, c) => {
          // Every column starts at another game, so the same cover isn't beside itself
          const column = Array.from({ length: Math.max(7, covers.length) }, (_, i) => covers[(i + c * 3) % covers.length]);
          return (
            <div key={c} className={`cover-column shrink-0 flex flex-col ${c % 2 ? "is-down" : ""}`} style={{ animationDuration: `${column.length * (8 + (c % 3))}s` }}>
              {/* Twice, so the loop has no visible jump */}
              {[...column, ...column].map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={src} alt="" className="block max-w-none w-32 h-32 sm:w-52 sm:h-52 mb-4 sm:mb-5 shrink-0 rounded-3xl object-cover bg-white/10" />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
