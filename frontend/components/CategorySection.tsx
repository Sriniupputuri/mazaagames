"use client";

import { useEffect, useState } from "react";
import { Icon } from "@iconify/react";
import { api } from "@mazaa/shared/lib/api";
import { Category } from "@mazaa/shared/types";

export interface CategoryFilter {
  type: "category" | "tag";
  value: string;
}

export interface CategoryItem {
  icon: string;
  label: string;
  filter: CategoryFilter | null; // null = clear / show all
}

interface Props {
  featured: CategoryItem[];
  regular: CategoryItem[];
  onSelect: (filter: CategoryFilter | null, label: string) => void;
  activeLabel?: string;
}

// Fallback data — used if the categories API is unreachable or hasn't been seeded yet.
// Managed for real via the admin panel's Categories page.
const FALLBACK_FEATURED: CategoryItem[] = [
  { icon: "fluent-emoji:racing-car",         label: "Car Games",        filter: { type: "category", value: "Racing" } },
  { icon: "fluent-emoji:pistol",             label: "Shooting Games",   filter: { type: "category", value: "Shooting" } },
  { icon: "fluent-emoji:puzzle-piece",       label: "Puzzle Games",     filter: { type: "category", value: "Puzzle" } },
  { icon: "fluent-emoji:boom",               label: "Action Games",     filter: { type: "category", value: "Action" } },
  { icon: "fluent-emoji:world-map",          label: "Adventure Games",  filter: { type: "category", value: "Adventure" } },
  { icon: "fluent-emoji:soccer-ball",        label: "Sports Games",     filter: { type: "category", value: "Sports" } },
];

const FALLBACK_REGULAR: CategoryItem[] = [
  { icon: "fluent-emoji:boxing-glove",       label: "Fighting Games",   filter: { type: "tag",      value: "fighting" } },
  { icon: "fluent-emoji:joystick",           label: "Arcade Games",     filter: { type: "category", value: "Arcade" } },
  { icon: "fluent-emoji:game-die",           label: "Strategy Games",   filter: { type: "category", value: "Strategy" } },
  { icon: "fluent-emoji:man-zombie",         label: "Zombie Games",     filter: { type: "tag",      value: "zombie" } },
  { icon: "fluent-emoji:ninja",              label: "Stickman Games",   filter: { type: "tag",      value: "stickman" } },
  { icon: "fluent-emoji:people-hugging",     label: "2 Player Games",   filter: { type: "tag",      value: "1v1" } },
  { icon: "fluent-emoji:chequered-flag",     label: "Racing Games",     filter: { type: "category", value: "Racing" } },
  { icon: "fluent-emoji:dress",              label: "Dress Up Games",   filter: { type: "tag",      value: "dress" } },
  { icon: "fluent-emoji:military-medal",     label: "War Games",        filter: { type: "tag",      value: "war" } },
  { icon: "fluent-emoji:shield",             label: "Tank Games",       filter: { type: "tag",      value: "tank" } },
  { icon: "fluent-emoji:t-rex",              label: "Dinosaur Games",   filter: { type: "tag",      value: "dino" } },
  { icon: "fluent-emoji:brain",              label: "Brain Games",      filter: { type: "tag",      value: "brain" } },
  { icon: "fluent-emoji:person-running",     label: "Running Games",    filter: { type: "tag",      value: "runner" } },
  { icon: "fluent-emoji:gem-stone",          label: "3D Games",         filter: { type: "tag",      value: "3d" } },
  { icon: "fluent-emoji:busts-in-silhouette",label: "Multiplayer Games",filter: { type: "tag",      value: "multiplayer" } },
  { icon: "fluent-emoji:trophy",             label: "Popular Games",    filter: { type: "tag",      value: "casual" } },
  { icon: "fluent-emoji:soap",               label: "Bubble Games",     filter: { type: "tag",      value: "bubble" } },
  { icon: "fluent-emoji:video-game",         label: "All Games",        filter: null },
];

export function toItem(c: Category): CategoryItem {
  return {
    icon: c.icon,
    label: c.label,
    filter: c.filterType === "all" ? null : { type: c.filterType, value: c.filterValue },
  };
}

function FeaturedCard({ item, active, onSelect }: {
  item: CategoryItem;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      onClick={onSelect}
      className="flex flex-col items-center justify-end gap-2 rounded-2xl p-4 pt-5 transition-all duration-200 hover:-translate-y-1 hover:shadow-xl w-full cursor-pointer"
      style={{
        background: active
          ? "linear-gradient(160deg, rgba(255,152,0,0.25), rgba(230,81,0,0.15))"
          : "rgba(255,255,255,0.85)",
        border: active
          ? "2px solid rgba(255,152,0,0.8)"
          : "1px solid rgba(0,0,0,0.08)",
        boxShadow: active ? "0 0 20px rgba(255,152,0,0.25)" : undefined,
        minHeight: "8.75rem",
      }}
    >
      <Icon icon={item.icon} width="5rem" height="5rem" />
      <span
        className="text-[0.6875rem] font-extrabold tracking-wider text-center leading-tight uppercase"
        style={{ color: active ? "#e65100" : "#160042" }}
      >
        {item.label}
      </span>
    </button>
  );
}

function RegularCard({ item, active, onSelect }: {
  item: CategoryItem;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      onClick={onSelect}
      className="flex items-center gap-3 rounded-xl px-3 py-3 h-full w-full transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg text-left cursor-pointer"
      style={{
        background: active
          ? "linear-gradient(135deg, rgba(255,152,0,0.22), rgba(230,81,0,0.12))"
          : "rgba(255,255,255,0.85)",
        border: active
          ? "2px solid rgba(255,152,0,0.8)"
          : "1px solid rgba(0,0,0,0.08)",
        boxShadow: active ? "0 0 16px rgba(255,152,0,0.2)" : undefined,
      }}
    >
      <div className="shrink-0">
        <Icon icon={item.icon} width="3.25rem" height="3.25rem" />
      </div>
      <span
        className="text-[0.6875rem] font-extrabold tracking-wider leading-tight uppercase"
        style={{ color: active ? "#e65100" : "#160042" }}
      >
        {item.label}
      </span>
    </button>
  );
}

/** Every fallback genre, featured first, for places that show them all in one list. */
export const FALLBACK_CATEGORIES: CategoryItem[] = [...FALLBACK_FEATURED, ...FALLBACK_REGULAR];

/** The genres set up in the admin panel (the fallback list until they load, unless the server already sent them). */
export function useCategories(initial?: Category[] | null) {
  const [featured, setFeatured] = useState<CategoryItem[]>(() => initial?.length ? initial.filter((c) => c.section === "featured").map(toItem) : FALLBACK_FEATURED);
  const [regular, setRegular] = useState<CategoryItem[]>(() => initial?.length ? initial.filter((c) => c.section === "regular").map(toItem) : FALLBACK_REGULAR);

  useEffect(() => {
    if (initial?.length) return;
    api
      .getCategories()
      .then((categories) => {
        if (categories.length === 0) return; // keep fallback until the admin adds some
        setFeatured(categories.filter((c) => c.section === "featured").map(toItem));
        setRegular(categories.filter((c) => c.section === "regular").map(toItem));
      })
      .catch(() => {}); // keep fallback if the API is unreachable
  }, [initial]);

  return { featured, regular };
}

export default function CategorySection({ featured, regular, onSelect, activeLabel = "" }: Props) {
  if (featured.length + regular.length === 0) return null;

  return (
    <section className="w-full px-4 md:px-6 lg:px-8 py-8">
      <div className="space-y-6">

        {/* Featured row — large square cards */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
          {featured.map((item) => (
            <FeaturedCard
              key={item.label}
              item={item}
              active={activeLabel === item.label}
              onSelect={() => onSelect(item.filter, item.label)}
            />
          ))}
        </div>

        {/* Regular grid — horizontal cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {regular.map((item) => (
            <RegularCard
              key={item.label}
              item={item}
              active={activeLabel === item.label}
              onSelect={() => onSelect(item.filter, item.label)}
            />
          ))}
        </div>

      </div>
    </section>
  );
}
