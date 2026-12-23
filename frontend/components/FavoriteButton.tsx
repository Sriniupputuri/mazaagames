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
      aria-label={isFav ? "Remove from favorites" : "Add to favorites"}
      title={isFav ? "Remove from favorites" : "Add to favorites"}
      className={`flex items-center justify-center gap-2 h-10 w-10 sm:h-12 sm:w-12 xl:w-auto xl:px-5 rounded-full transition-all cursor-pointer disabled:cursor-not-allowed ${className}`}
      style={{
        background: isFav ? "rgba(239,68,68,0.15)" : "rgba(255,255,255,0.1)",
        border: `1px solid ${isFav ? "rgba(239,68,68,0.5)" : "transparent"}`,
        color: isFav ? "#f87171" : "rgba(255,255,255,0.85)",
      }}
    >
      <svg
        className="w-5 h-5"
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
      <span className="hidden xl:inline text-sm font-bold">{isFav ? "Saved" : "Save"}</span>
    </button>
  );
}
