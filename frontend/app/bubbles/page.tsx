"use client";

import { useEffect, useMemo, useState } from "react";
import BubbleField from "@/components/BubbleField";
import { api } from "@/lib/api";
import { Game } from "@/types";

export default function BubblesPage() {
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  // The Search bubble filters games by title (and tags)
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return games;
    return games.filter((g) => g.title.toLowerCase().includes(q) || g.tags?.some((t) => t.toLowerCase().includes(q)));
  }, [games, query]);

  useEffect(() => {
    api
      .getGames()
      .then(setGames)
      .catch(() => setGames([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="relative z-10 p-3 md:p-5">
      {!loading && query.trim() && shown.length === 0 && (
        <p className="text-center font-bold py-24" style={{ color: "#7c2d12" }}>
          No games match “{query.trim()}”.
        </p>
      )}
      <BubbleField games={shown} loading={loading} onSearch={setQuery} />
    </div>
  );
}
