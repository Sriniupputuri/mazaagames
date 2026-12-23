"use client";

import { useEffect, useRef } from "react";
import CenteredIcon from "@mazaa/shared/components/CenteredIcon";
import SidebarExtras from "@/components/SidebarExtras";
import type { CategoryFilter, CategoryItem } from "@/components/CategorySection";

/*
 * Genres that are always in view on the home and game pages: an icon sidebar on the left on
 * desktops, a swipeable bar at the top on phones and tablets. Lists every genre from the
 * admin panel's Categories page; the list scrolls on its own when it's longer than the screen.
 */

interface Props {
  items: CategoryItem[];
  /** The genre being shown (null = all games), and the name it was picked by. */
  active: CategoryFilter | null;
  activeLabel: string;
  onSelect: (filter: CategoryFilter | null, label: string) => void;
}

const ALL: CategoryItem = { icon: "fluent-emoji:video-game", label: "All Games", filter: null };

const sameFilter = (a: CategoryFilter | null, b: CategoryFilter | null) =>
  a?.type === b?.type && a?.value === b?.value;

export default function GenreNav({ items, active, activeLabel, onSelect }: Props) {
  const navRef = useRef<HTMLElement>(null);
  const genres = [ALL, ...items.filter((i) => i.filter)];

  // Two genres can share a filter (Car and Racing), so go by name first. Links from other
  // pages may come without a known name: then the first genre with that filter.
  const current = active
    ? genres.find((i) => i.label === activeLabel && sameFilter(i.filter, active)) ??
      genres.find((i) => sameFilter(i.filter, active))
    : ALL;
  const currentLabel = current?.label;

  // Keep the selected genre in view inside the list (scrolls the list only, never the page)
  useEffect(() => {
    const nav = navRef.current;
    const button = nav?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!nav || !button) return;
    const n = nav.getBoundingClientRect();
    const b = button.getBoundingClientRect();
    nav.scrollBy({
      left: b.left + b.width / 2 - (n.left + n.width / 2),
      top: b.top + b.height / 2 - (n.top + n.height / 2),
      behavior: "smooth",
    });
  }, [currentLabel, items.length]);

  return (
    // Keeps the closed sidebar's width in the page, so opening it slides over the games
    // instead of pushing them. On phones it's just the bar. It sticks right below GamesNavbar.
    <div className="sticky top-14 lg:top-20 z-30 shrink-0 w-full lg:w-[4.5rem] lg:h-[calc(100vh-5rem)] lg:self-start lg:pt-2 lg:pb-3 lg:pl-3">
      <nav
        ref={navRef}
        aria-label="Game genres"
        // Opens on hover, or when reached with the keyboard. On desktops it's a floating glass
        // panel: clear while closed, tinted while open so the names read well over the games.
        className="group genre-scroll w-full lg:h-full lg:w-[3.75rem] lg:hover:w-[17.5rem] lg:has-[:focus-visible]:w-[17.5rem] lg:hover:shadow-2xl bg-[rgba(11,0,33,0.9)] lg:bg-white/[0.07] lg:hover:bg-[rgba(58,28,120,0.72)] lg:has-[:focus-visible]:bg-[rgba(58,28,120,0.72)] backdrop-blur-xl lg:rounded-2xl lg:border lg:border-white/10 lg:transition-[width,background-color] lg:duration-200 motion-reduce:transition-none overflow-x-auto lg:overflow-x-hidden lg:overflow-y-auto overscroll-contain"
      >
        {/* 3px more on the left than the right, to balance the 3px scrollbar: keeps the icons centred */}
        <ul className="flex lg:flex-col gap-2 lg:gap-1 w-max lg:w-full px-4 md:px-6 lg:pl-[0.4375rem] lg:pr-1 py-2 lg:py-3">
          {genres.map((item) => {
            const on = item === current;
            return (
              // "All" is only in the phone bar; everywhere, picking the selected genre again shows all games
              <li key={item.label} className={item === ALL ? "lg:hidden" : undefined}>
                <button
                  type="button"
                  aria-pressed={on}
                  aria-label={item.label}
                  onClick={() => (on ? onSelect(null, ALL.label) : onSelect(item.filter, item.label))}
                  className={`flex items-center justify-center lg:justify-start gap-2 lg:gap-3 lg:w-full min-h-11 px-4 lg:pl-1.5 lg:pr-2 lg:py-1.5 lg:overflow-hidden rounded-full lg:rounded-xl whitespace-nowrap text-sm font-bold cursor-pointer transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 ${
                    on ? "text-white" : "text-white/75 hover:text-white bg-white/5 lg:bg-transparent hover:bg-white/10"
                  }`}
                  style={on ? { background: "rgba(255,152,0,0.25)", boxShadow: "inset 0 0 0 1px rgba(255,152,0,0.8)" } : undefined}
                >
                  <CenteredIcon
                    icon={item.icon}
                    className="shrink-0 w-6 h-6 lg:w-8 lg:h-8"
                    aria-hidden
                    // Shown when the icon name doesn't exist (or hasn't loaded yet)
                    fallback={<span className="shrink-0 flex items-center justify-center w-6 h-6 lg:w-8 lg:h-8 rounded-md bg-white/15 text-sm font-extrabold" aria-hidden>{item.label.charAt(0)}</span>}
                  />
                  {/* Phones: "Puzzle". Desktop: "Puzzle Games", shown while the sidebar is open. */}
                  <span className="lg:hidden">{item.label.replace(/ games$/i, "")}</span>
                  <span className="hidden lg:block opacity-0 group-hover:opacity-100 group-has-[:focus-visible]:opacity-100 transition-opacity duration-200">
                    {item.label}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <SidebarExtras className="hidden lg:group-hover:block lg:group-has-[:focus-visible]:block" />
      </nav>
    </div>
  );
}
