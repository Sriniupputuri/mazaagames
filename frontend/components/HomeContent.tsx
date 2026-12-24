"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Footer from "@/components/Footer";
import GameGrid from "@/components/GameGrid";
import AboutSection from "@/components/AboutSection";
import CategorySection, { CategoryFilter, useCategories } from "@/components/CategorySection";
import GamesNavbar from "@/components/GamesNavbar";
import TopGames from "@/components/TopGames";
import AllGames from "@/components/AllGames";
import GenreRows, { withGames } from "@/components/GenreRows";
import GenreNav from "@/components/GenreNav";
import AdSlot, { hasAd } from "@/components/AdSlot";
import { api } from "@mazaa/shared/lib/api";
import { getCategoryMeta, CategoryMeta } from "@mazaa/shared/data/categoryContent";
import type { Category, Game } from "@mazaa/shared/types";

function useDebounce<T>(value: T, delay = 300): T {
  const [d, setD] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setD(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return d;
}

interface Props {
  /** What the server already read from the API, or null if it could not */
  initialGames: Game[] | null;
  initialCategories: Category[] | null;
}

export default function HomeContent({ initialGames, initialCategories }: Props) {
  const searchParams = useSearchParams();
  const router = useRouter();

  // Links can open the page on a genre or a search: /?category=…, /?tag=… (with &label=…), /?search=…
  const initCategory = searchParams.get("category") ?? "";
  const initTag      = searchParams.get("tag") ?? "";
  const initSearch   = searchParams.get("search") ?? "";
  const initLabel    = searchParams.get("label") ?? "";
  const fromLink     = [initCategory, initTag, initSearch].some(Boolean) ? searchParams.toString() : "";

  const [query,       setQuery]       = useState(initSearch);
  const [category,    setCategory]    = useState(initCategory);
  const [tagFilter,   setTagFilter]   = useState(initTag);
  const [activeLabel, setActiveLabel] = useState(initLabel);
  const [activeMeta,  setActiveMeta]  = useState<CategoryMeta | undefined>(
    initCategory ? getCategoryMeta(initCategory) : undefined
  );
  const [games,    setGames]    = useState<Game[]>(fromLink ? [] : initialGames ?? []);
  const [loading,  setLoading]  = useState(!!fromLink || !initialGames);
  const [allGames, setAllGames] = useState<Game[]>(initialGames ?? []);
  const [allLoading, setAllLoading] = useState(!initialGames);

  const categories = useCategories(initialCategories);
  const featured = withGames(categories.featured, allGames);
  const regular = withGames(categories.regular, allGames);
  const activeFilter: CategoryFilter | null = category
    ? { type: "category", value: category }
    : tagFilter
      ? { type: "tag", value: tagFilter }
      : null;

  const mainRef = useRef<HTMLElement>(null);
  const lastFetch = useRef(0);

  // Search once typing pauses; clearing the box (or picking a genre) applies at once
  const debounced = useDebounce(query.trim());
  const search = query.trim() ? debounced : "";

  // The same kind of link clicked while already on this page
  const [seenLink, setSeenLink] = useState(fromLink);
  if (fromLink !== seenLink) {
    setSeenLink(fromLink);
    if (fromLink) {
      setQuery(initSearch);
      setCategory(initCategory);
      setTagFilter(initTag);
      setActiveLabel(initLabel);
      setActiveMeta(initCategory ? getCategoryMeta(initCategory) : undefined);
    }
  }

  // Clean up the address after reading it, so bookmarking / refreshing is clean
  useEffect(() => {
    if (!fromLink) return;
    mainRef.current?.scrollIntoView();
    router.replace("/", { scroll: false });
  }, [fromLink, router]);

  const fetchGames = useCallback(async (q: string, cat: string, tag: string) => {
    const id = ++lastFetch.current; // ignore answers that arrive after a newer request
    if (!q && !cat && !tag && initialGames) { // all games: the server already sent them
      setGames(initialGames);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await api.getGames({
        search: q || tag || undefined,
        category: cat || undefined,
      });
      if (id === lastFetch.current) setGames(data);
    } catch {
      if (id === lastFetch.current) setGames([]);
    } finally {
      if (id === lastFetch.current) setLoading(false);
    }
  }, [initialGames]);

  useEffect(() => {
    fetchGames(search, category, tagFilter);
  }, [search, category, tagFilter, fetchGames]);

  // Unfiltered catalog for the sitewide "Top free games" / "Exclusive games"
  // panels, so they stay accurate regardless of what's currently filtered above.
  useEffect(() => {
    if (initialGames) return;
    api.getGames().then(setAllGames).catch(() => setAllGames([])).finally(() => setAllLoading(false));
  }, [initialGames]);

  const applyFilter = (filter: CategoryFilter | null, label: string, scrollUp = true) => {
    setQuery("");
    if (!filter) {
      setCategory("");
      setTagFilter("");
      setActiveLabel("");
      setActiveMeta(undefined);
    } else if (filter.type === "category") {
      setCategory(filter.value);
      setTagFilter("");
      setActiveLabel(label);
      setActiveMeta(getCategoryMeta(filter.value));
    } else {
      setTagFilter(filter.value);
      setCategory("");
      setActiveLabel(label);
      setActiveMeta(undefined);
    }
    if (scrollUp) mainRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Searching looks through all games, so it drops the chosen genre
  const handleSearch = (q: string) => {
    if (q) applyFilter(null, "");
    setQuery(q);
  };

  const handleFooterCategory = (cat: string | null, label: string) => {
    applyFilter(cat ? { type: "category", value: cat } : null, label);
  };

  return (
    <div className="poki-bg relative" style={{ minHeight: "100vh" }}>
      <div className="relative z-10 flex flex-col min-h-screen">
        <GamesNavbar
          query={query}
          onSearch={handleSearch}
          games={allGames}
          genres={[...featured, ...regular]}
          onGenre={(filter, label) => applyFilter(filter, label)}
          resultsOnPage
          onLogo={() => {
            applyFilter(null, "", false);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          onShowResults={() => mainRef.current?.scrollIntoView({ behavior: "smooth" })}
        />

        <div className="flex-1 flex flex-col lg:flex-row">
        <GenreNav
          items={[...featured, ...regular]}
          active={activeFilter}
          activeLabel={activeLabel}
          onSelect={(filter, label) => applyFilter(filter, label)}
        />

        <div className="flex-1 min-w-0 flex flex-col [overflow-anchor:none]">
        <main
          ref={mainRef}
          className="flex-1 w-full px-4 md:px-6 lg:px-8 pt-5 lg:pt-2 pb-6 scroll-mt-[7.25rem] lg:scroll-mt-20"
        >
          {activeFilter || query || (!allLoading && allGames.length === 0) ? (
            // A genre or a search: just its own games, all in view
            <GameGrid
              uniform
              // While searching, keep the current games up instead of flashing placeholders
              loading={loading && !query}
              games={games}
              activeLabel={activeLabel}
            />
          ) : (
            <>
              <TopGames games={allGames} loading={allLoading} />
              <GenreRows
                items={[...featured, ...regular]}
                games={allGames}
                onSelect={(filter, label) => applyFilter(filter, label)}
              />
              <AllGames games={allGames} loading={allLoading} />
            </>
          )}
        </main>

        <CategorySection
          featured={featured}
          regular={regular}
          onSelect={(filter, label) => applyFilter(filter, label)}
          activeLabel={activeLabel}
        />

        {hasAd(AD_SLOT_BANNER) && (
          <div className="w-full px-4 md:px-6 lg:px-8 py-4">
            <AdSlot slot={AD_SLOT_BANNER} height={90} />
          </div>
        )}

        <AboutSection activeMeta={activeMeta} games={allGames} />

        <Footer wide games={allGames} onCategorySelect={handleFooterCategory} />
        </div>
        </div>
      </div>
    </div>
  );
}

// AdSense ad unit ID (AdSense → Ads → By ad unit). No ad is shown until it's set.
const AD_SLOT_BANNER = process.env.NEXT_PUBLIC_ADSENSE_SLOT_GAMES_BANNER;
