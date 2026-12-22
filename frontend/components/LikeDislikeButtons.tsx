"use client";

import { useState, useEffect, useRef } from "react";
import { useAuth } from "@mazaa/shared/contexts/AuthContext";
import { api } from "@mazaa/shared/lib/api";

interface Props {
  gameId: string;
  initialLikes: number;
  initialDislikes: number;
}

function formatCount(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(1)}K` : String(n);
}

export default function LikeDislikeButtons({ gameId, initialLikes, initialDislikes }: Props) {
  const { user } = useAuth();
  const [likes, setLikes] = useState(initialLikes);
  const [dislikes, setDislikes] = useState(initialDislikes);
  const [liked, setLiked] = useState(false);
  const [disliked, setDisliked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [promptFor, setPromptFor] = useState<"like" | "dislike" | null>(null);
  const dismissTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setLiked(!!user?.likedGames?.includes(gameId));
    setDisliked(!!user?.dislikedGames?.includes(gameId));
  }, [user, gameId]);

  useEffect(() => {
    return () => { if (dismissTimer.current) clearTimeout(dismissTimer.current); };
  }, []);

  const showLoginPrompt = (action: "like" | "dislike") => {
    setPromptFor(action);
    if (dismissTimer.current) clearTimeout(dismissTimer.current);
    dismissTimer.current = setTimeout(() => setPromptFor(null), 4000);
  };

  const openLogin = () => {
    setPromptFor(null);
    document.dispatchEvent(new CustomEvent("auth:open"));
  };

  const react = async (action: "like" | "dislike") => {
    if (!user) { showLoginPrompt(action); return; }
    if (loading) return;
    setLoading(true);
    try {
      const res = action === "like" ? await api.likeGame(gameId) : await api.dislikeGame(gameId);
      setLikes(res.likes);
      setDislikes(res.dislikes);
      setLiked(res.liked);
      setDisliked(res.disliked);
    } catch {
      // silently ignore
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="relative">
        <button
          title="Like"
          disabled={loading}
          onClick={() => react("like")}
          className="flex items-center gap-1 sm:gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
          style={{ color: liked ? "#3b82f6" : "#64748b" }}
          onMouseEnter={e => { if (!liked) e.currentTarget.style.color = "#3b82f6"; }}
          onMouseLeave={e => { if (!liked) e.currentTarget.style.color = "#64748b"; }}
        >
          <svg className="w-4 h-4 sm:w-5 sm:h-5 lg:w-4 lg:h-4 xl:w-5 xl:h-5" fill={liked ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
          </svg>
          <span className="text-[10px] sm:text-xs lg:text-[10px] xl:text-xs font-bold">{formatCount(likes)}</span>
        </button>
        {promptFor === "like" && <LoginTooltip onLogin={openLogin} onDismiss={() => setPromptFor(null)} />}
      </div>

      <div className="relative">
        <button
          title="Dislike"
          disabled={loading}
          onClick={() => react("dislike")}
          className="flex items-center gap-1 sm:gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
          style={{ color: disliked ? "#ef4444" : "#64748b" }}
          onMouseEnter={e => { if (!disliked) e.currentTarget.style.color = "#ef4444"; }}
          onMouseLeave={e => { if (!disliked) e.currentTarget.style.color = "#64748b"; }}
        >
          <svg className="w-4 h-4 sm:w-5 sm:h-5 lg:w-4 lg:h-4 xl:w-5 xl:h-5" fill={disliked ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M10 14H5.236a2 2 0 01-1.789-2.894l3.5-7A2 2 0 018.736 3h4.018c.163 0 .326.02.485.06L17 4m-7 10v2a2 2 0 002 2h.095c.5 0 .905-.405.905-.905 0-.714.211-1.412.608-2.006L17 13V4m-7 10h2m5-10h2a2 2 0 012 2v6a2 2 0 01-2 2h-2.5" />
          </svg>
          <span className="text-[10px] sm:text-xs lg:text-[10px] xl:text-xs font-bold">{formatCount(dislikes)}</span>
        </button>
        {promptFor === "dislike" && <LoginTooltip onLogin={openLogin} onDismiss={() => setPromptFor(null)} />}
      </div>
    </>
  );
}

function LoginTooltip({ onLogin, onDismiss }: { onLogin: () => void; onDismiss: () => void }) {
  return (
    <div
      className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-30 w-44 rounded-xl p-3 text-center shadow-xl"
      style={{ background: "rgba(11,0,33,0.97)", border: "1px solid rgba(255,152,0,0.3)", backdropFilter: "blur(20px)" }}
    >
      <button
        onClick={onDismiss}
        className="absolute top-1 right-1.5 leading-none cursor-pointer"
        style={{ color: "#64748b" }}
        aria-label="Dismiss"
      >
        ×
      </button>
      <p className="text-[11px] font-medium mb-2" style={{ color: "#e2e8f0" }}>
        Log in to rate this game
      </p>
      <button
        onClick={onLogin}
        className="w-full py-1.5 rounded-lg text-[11px] font-semibold text-white cursor-pointer"
        style={{ background: "linear-gradient(135deg,#ff9800,#ff2975)" }}
      >
        Log in
      </button>
      <div
        className="absolute top-full left-1/2 -translate-x-1/2 w-2.5 h-2.5 rotate-45"
        style={{ background: "rgba(11,0,33,0.97)", borderRight: "1px solid rgba(255,152,0,0.3)", borderBottom: "1px solid rgba(255,152,0,0.3)", marginTop: "-6px" }}
      />
    </div>
  );
}
