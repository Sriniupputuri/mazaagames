"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@mazaa/shared/contexts/AuthContext";
import { api } from "@mazaa/shared/lib/api";

interface Props {
  gameId: string;
  className?: string;
}

export default function FavoriteButton({ gameId, className = "" }: Props) {
  const { user } = useAuth();
  const [isFav, setIsFav] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) setIsFav(user.favorites.includes(gameId));
  }, [user, gameId]);

  const handleClick = async () => {
    if (!user) {
      document.dispatchEvent(new CustomEvent("auth:open"));
      return;
    }
    setLoading(true);
    try {
      if (isFav) {
        await api.removeFavorite(gameId);
        setIsFav(false);
      } else {
        await api.addFavorite(gameId);
        setIsFav(true);
      }
    } catch {
      // silently ignore
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleClick}
      disabled={loading}
      title={isFav ? "Remove from favorites" : "Add to favorites"}
      className={`flex items-center gap-1 sm:gap-1.5 lg:gap-1 xl:gap-1.5 px-2 py-1.5 sm:px-3 sm:py-2 lg:px-2 lg:py-1.5 xl:px-3 xl:py-2 rounded-lg transition-all cursor-pointer disabled:cursor-not-allowed ${className}`}
      style={{
        background: isFav ? "rgba(239,68,68,0.15)" : "rgba(255,255,255,0.06)",
        border: `1px solid ${isFav ? "rgba(239,68,68,0.5)" : "rgba(255,255,255,0.12)"}`,
        color: isFav ? "#f87171" : "#94a3b8",
      }}
    >
      <svg
        className="w-3.5 h-3.5 sm:w-4 sm:h-4 lg:w-3.5 lg:h-3.5 xl:w-4 xl:h-4"
        fill={isFav ? "currentColor" : "none"}
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
        />
      </svg>
      <span className="text-xs sm:text-sm lg:text-xs xl:text-sm font-medium">{isFav ? "Saved" : "Save"}</span>
    </button>
  );
}
