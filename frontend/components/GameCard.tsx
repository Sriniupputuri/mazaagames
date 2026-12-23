"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import GameImage from "@/components/GameImage";
import LogoSparks from "./LogoSparks";
import { Game } from "@mazaa/shared/types";

interface GameCardProps {
  game: Game;
  size?: 1 | 2 | 3;
  /** The name always visible under a landscape picture, instead of over the picture on hover. */
  caption?: boolean;
  /** In view as soon as the page opens: its picture loads first. */
  eager?: boolean;
}

export default function GameCard({ game, size = 1, caption = false, eager = false }: GameCardProps) {
  const [hovered, setHovered] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const handleEnter = () => {
    setHovered(true);
    if (videoRef.current && game.previewVideo) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => {});
    }
  };

  const handleLeave = () => {
    setHovered(false);
    if (videoRef.current) videoRef.current.pause();
  };

  const titleSize  = size === 3 ? "text-sm" : size === 2 ? "text-[0.6875rem]" : "text-[0.5625rem]";
  const overlayPad = size === 3 ? "px-3 pb-3" : size === 2 ? "px-2 pb-2" : "px-1.5 pb-1.5";

  return (
    <Link href={`/games/${game.slug}`} className={`game-card block w-full ${caption ? "" : "h-full"}`}>
      <div
        className={`relative w-full rounded-2xl cursor-pointer ${caption ? "aspect-[4/3]" : "h-full"}`}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        style={{
          boxShadow: hovered
            ? "0 12px 36px rgba(0,0,0,0.55)"
            : "0 4px 12px rgba(0,0,0,0.25)",
          transform: hovered ? "scale(1.07)" : "scale(1)",
          zIndex: hovered ? 2 : 0,
          transition: "transform 0.18s ease, box-shadow 0.18s ease",
        }}
      >
        <div className="relative w-full h-full rounded-2xl overflow-hidden">
          {/* Static thumbnail */}
          <GameImage
            src={game.thumbnail}
            alt={caption ? "" : game.title}
            eager={eager}
            className={`transition-all duration-500 ${
              hovered && game.previewVideo ? "opacity-0" : "opacity-100"
            }`}
            sizes={`(max-width: 640px) ${caption ? "50vw" : "30vw"}, (max-width: 1024px) 25vw, 16vw`}
          />

          {/* Preview video */}
          {game.previewVideo && (
            <video
              ref={videoRef}
              src={game.previewVideo}
              muted
              loop
              playsInline
              preload="none"
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
                hovered ? "opacity-100" : "opacity-0"
              }`}
            />
          )}

          {/* Gradient — darkens on hover to make text readable */}
          <div
            className="absolute inset-0"
            style={{
              background: hovered && !caption
                ? "linear-gradient(to top, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.2) 55%, transparent 100%)"
                : "linear-gradient(to top, rgba(0,0,0,0.3) 0%, transparent 40%)",
              transition: "background 0.2s ease",
            }}
          />

          {/* Title — appears on hover */}
          {!caption && <div
            className={`absolute bottom-0 left-0 right-0 ${overlayPad}`}
            style={{
              opacity: hovered ? 1 : 0,
              transform: hovered ? "translateY(0)" : "translateY(5px)",
              transition: "opacity 0.18s ease, transform 0.18s ease",
            }}
          >
            <p className={`text-white font-bold leading-tight truncate drop-shadow ${titleSize}`}>
              {game.title}
            </p>
          </div>}
        </div>

        {/* Outside the box above, which would cut them off */}
        <LogoSparks className="card-sparks" />
      </div>
      {caption && <p className="relative z-[3] mt-2 text-xs sm:text-sm font-bold text-white/80 truncate">{game.title}</p>}
    </Link>
  );
}
