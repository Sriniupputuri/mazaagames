"use client";

import { useEffect, useMemo, useState } from "react";
import BubbleField from "@/components/BubbleField";
import HomeAd, { homeAdRect } from "@/components/HomeAd";
import { api } from "@mazaa/shared/lib/api";
import { Game } from "@mazaa/shared/types";
import type { CategoryFilter } from "@/components/CategorySection";

export default function HomePage() {
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState<{ filter: CategoryFilter; label: string } | null>(null);

  // The genre ring narrows games to one genre (a category, or a tag); Search then filters by title (and tags)
  const shown = useMemo(() => {
    let list = games;
    if (genre) {
      const v = genre.filter.value.toLowerCase();
      list =
        genre.filter.type === "category"
          ? list.filter((g) => g.category?.toLowerCase() === v)
          : list.filter((g) => g.tags?.some((t) => t.toLowerCase().includes(v)) || g.title.toLowerCase().includes(v));
    }
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((g) => g.title.toLowerCase().includes(q) || g.tags?.some((t) => t.toLowerCase().includes(q)));
  }, [games, query, genre]);

  useEffect(() => {
    api
      .getGames()
      .then((list) => {
        setGames(list);
        // Links like /?category=Racing&label=Racing%20Games (footer, game page) open on that genre
        const params = new URLSearchParams(window.location.search);
        const category = params.get("category");
        if (category) setGenre({ filter: { type: "category", value: category }, label: params.get("label") || category });
      })
      .catch(() => setGames([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="relative z-10 p-3 md:p-5">
      {!loading && (query.trim() || genre) && shown.length === 0 && (
        <p className="text-center font-bold py-24" style={{ color: "#ffcc80" }}>
          {query.trim() ? `No ${genre ? genre.label.toLowerCase() : "games"} match “${query.trim()}”.` : `No ${genre!.label.toLowerCase()} yet.`}
        </p>
      )}
      <HomeAd />
      <BubbleField
        games={shown}
        keepClear={homeAdRect}
        loading={loading}
        onSearch={setQuery}
        onGenre={(filter, label) => setGenre(filter ? { filter, label } : null)}
      />
    </div>
  );
}
