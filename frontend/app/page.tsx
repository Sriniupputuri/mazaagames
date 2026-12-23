import { Suspense } from "react";
import { connection } from "next/server";
import HomeContent from "@/components/HomeContent";
import type { Category, Game } from "@mazaa/shared/types";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

/** Reads a list from the API and keeps it for a minute. Null if the API does not answer: the browser asks then. */
async function getList<T>(path: string): Promise<T[] | null> {
  try {
    const res = await fetch(`${API}${path}`, { next: { revalidate: 60 }, signal: AbortSignal.timeout(3000) });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

/** The games are already in the page's HTML, so their pictures start loading at once. */
export default async function HomePage() {
  await connection(); // made per visit, not once at build time
  const [games, categories] = await Promise.all([
    getList<Game>("/api/games"),
    getList<Category>("/api/categories"),
  ]);

  return (
    <Suspense
      fallback={
        <div className="poki-bg flex items-center justify-center min-h-screen">
          <div className="w-12 h-12 rounded-full border-4 border-white border-t-transparent animate-spin" />
        </div>
      }
    >
      <HomeContent initialGames={games} initialCategories={categories} />
    </Suspense>
  );
}
