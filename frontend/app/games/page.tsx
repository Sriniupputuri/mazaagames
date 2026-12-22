"use client";

import { useState, useEffect, useCallback, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Footer from "@/components/Footer";
import GameGrid from "@/components/GameGrid";
import AboutSection from "@/components/AboutSection";
import CategorySection, { CategoryFilter } from "@/components/CategorySection";
import AdSlot from "@/components/AdSlot";
import { api } from "@mazaa/shared/lib/api";
import { getCategoryMeta, CategoryMeta } from "@mazaa/shared/data/categoryContent";
import { Game } from "@mazaa/shared/types";

function useDebounce<T>(value: T, delay = 350): T {
  const [d, setD] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setD(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return d;
}

function HomeContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  // Seed initial state from URL params (set by game-page footer navigation)
  const initCategory = searchParams.get("category") ?? "";
  const initLabel    = searchParams.get("label") ?? "";

  const [query,       setQuery]       = useState("");
  const [category,    setCategory]    = useState(initCategory);
  const [tagFilter,   setTagFilter]   = useState("");
  const [activeLabel, setActiveLabel] = useState(initLabel);
  const [activeMeta,  setActiveMeta]  = useState<CategoryMeta | undefined>(
    initCategory ? getCategoryMeta(initCategory) : undefined
  );
  const [games,    setGames]    = useState<Game[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [allGames, setAllGames] = useState<Game[]>([]);

  const dq      = useDebounce(query);
  const mainRef = useRef<HTMLElement>(null);

  // Clean up URL after reading params so bookmarking / refreshing is clean
  useEffect(() => {
    if (initCategory || initLabel) {
      router.replace("/games", { scroll: false });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchGames = useCallback(async (q: string, cat: string, tag: string) => {
    setLoading(true);
    try {
      const data = await api.getGames({
        search: q || tag || undefined,
        category: cat || undefined,
      });
      setGames(data);
    } catch {
      setGames([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGames(dq, category, tagFilter);
  }, [dq, category, tagFilter, fetchGames]);

  // Unfiltered catalog for the sitewide "Top free games" / "Exclusive games"
  // panels, so they stay accurate regardless of what's currently searched/filtered above.
  useEffect(() => {
    api.getGames().then(setAllGames).catch(() => setAllGames([]));
  }, []);

  const handleSearch = (q: string) => {
    setQuery(q);
    setCategory("");
    setTagFilter("");
    setActiveLabel("");
    setActiveMeta(undefined);
  };

  const applyFilter = (filter: CategoryFilter | null, label: string, scrollUp = true) => {
    if (!filter) {
      setCategory("");
      setTagFilter("");
      setQuery("");
      setActiveLabel("");
      setActiveMeta(undefined);
    } else if (filter.type === "category") {
      setCategory(filter.value);
      setTagFilter("");
      setQuery("");
      setActiveLabel(label);
      setActiveMeta(getCategoryMeta(filter.value));
    } else {
      setTagFilter(filter.value);
      setCategory("");
      setQuery("");
      setActiveLabel(label);
      setActiveMeta(undefined);
    }
    if (scrollUp) mainRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleFooterCategory = (cat: string | null, label: string) => {
    applyFilter(cat ? { type: "category", value: cat } : null, label);
  };

  return (
    <div className="poki-bg relative" style={{ minHeight: "100vh" }}>
      <div className="relative z-10 flex flex-col min-h-screen">

        <main
          ref={mainRef}
          className="flex-1 max-w-screen-2xl mx-auto w-full px-4 md:px-10 lg:px-16 xl:px-20 pt-5 pb-6"
        >
          <GameGrid
            showLogo
            loading={loading}
            games={games}
            onSearch={handleSearch}
            searchQuery={query}
            activeLabel={activeLabel}
          />
        </main>

        <CategorySection
          onSelect={(filter, label) => applyFilter(filter, label)}
          activeLabel={activeLabel}
        />

        <div className="max-w-screen-2xl mx-auto w-full px-4 md:px-10 lg:px-16 xl:px-20 py-4">
          <AdSlot slot="0000000003" height={90} placeholderLabel="728 × 90" />
        </div>

        <AboutSection activeMeta={activeMeta} topGames={games} allGames={allGames} />

        <Footer onCategorySelect={handleFooterCategory} />

      </div>
    </div>
  );
}

export default function AllGamesPage() {
  return (
    <Suspense
      fallback={
        <div className="poki-bg flex items-center justify-center min-h-screen">
          <div className="w-12 h-12 rounded-full border-4 border-white border-t-transparent animate-spin" />
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
