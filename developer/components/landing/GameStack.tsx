"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { api } from "@mazaa/shared/lib/api";
import { Game } from "@mazaa/shared/types";

const VISIBLE = 4;
const EVERY_MS = 2600;

// Where a card sits by its place in the pile: 0 is the front one, -1 has just been dealt away
const PLACES = [
  { x: "0%", y: "0%", rotate: -5, scale: 1, opacity: 1 },
  { x: "13%", y: "-12%", rotate: 4, scale: 0.92, opacity: 1 },
  { x: "2%", y: "-23%", rotate: -2, scale: 0.84, opacity: 1 },
  { x: "11%", y: "-32%", rotate: 6, scale: 0.76, opacity: 0 },
];
const GONE = { x: "-55%", y: "22%", rotate: -24, scale: 1, opacity: 0 };

/** Live games from the site as a pile of photo cards; the front one is dealt away every few seconds. */
export default function GameStack() {
  const [games, setGames] = useState<Game[]>([]);
  const [turn, setTurn] = useState(0);
  const still = useReducedMotion();

  useEffect(() => {
    // Only decoration: without the API the page simply has no cards
    api.getGames().then((all) => setGames(all.filter((g) => g.thumbnail).slice(0, 10))).catch(() => {});
  }, []);

  const canDeal = games.length > VISIBLE;
  useEffect(() => {
    if (still || !canDeal) return;
    const id = setInterval(() => { if (!document.hidden) setTurn((t) => t + 1); }, EVERY_MS);
    return () => clearInterval(id);
  }, [still, canDeal]);

  // The dealt card (turn - 1) stays mounted for its way out
  const cards = canDeal
    ? Array.from({ length: VISIBLE + 1 }, (_, i) => turn - 1 + i).filter((n) => n >= 0)
    : games.slice(0, VISIBLE).map((_, i) => i);

  return (
    <div className="relative w-full aspect-[5/6]" aria-hidden>
      {cards.map((n) => {
        const game = games[n % games.length];
        const place = n - turn;
        return (
          <motion.div
            key={n}
            className="absolute inset-0 p-[4%] pb-0 rounded-md bg-[#fffaf0] text-[#160042] shadow-[0_24px_50px_rgba(90,30,0,0.35)] flex flex-col"
            style={{ zIndex: 10 - place }}
            initial={{ ...PLACES[VISIBLE - 1], opacity: 0 }}
            animate={place < 0 ? GONE : PLACES[place]}
            transition={{ duration: still ? 0 : 0.7, ease: [0.3, 0.9, 0.3, 1] }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={game.thumbnail} alt="" className="w-full aspect-square object-cover rounded-sm bg-[#ffe0ae]" />
            <p className="flex-1 min-h-0 flex items-center text-lg sm:text-2xl font-black"><span className="truncate">{game.title}</span></p>
          </motion.div>
        );
      })}
    </div>
  );
}
