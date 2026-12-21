"use client";

const CATEGORIES = ["All","Action","Puzzle","Arcade","Racing","Sports","Adventure","Strategy","Shooting"];
const ICONS: Record<string, string> = {
  All:"🎮", Action:"⚔️", Puzzle:"🧩", Arcade:"🕹️",
  Racing:"🏎️", Sports:"⚽", Adventure:"🗺️", Strategy:"♟️", Shooting:"🎯",
};

interface Props { active: string; onChange: (cat: string) => void; }

export default function CategoryFilter({ active, onChange }: Props) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
      {CATEGORIES.map((cat) => {
        const isActive = cat === active;
        return (
          <button
            key={cat}
            onClick={() => onChange(cat)}
            className="cat-pill flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-bold shrink-0 cursor-pointer"
            style={{
              background: isActive ? "rgba(11,0,33,0.85)" : "rgba(255,255,255,0.25)",
              color: isActive ? "#ff9800" : "#fff",
              border: isActive ? "2px solid #ff9800" : "2px solid rgba(255,255,255,0.35)",
              boxShadow: isActive ? "0 4px 16px rgba(0,0,0,0.35)" : "none",
              backdropFilter: "blur(8px)",
            }}
          >
            <span className="text-base leading-none">{ICONS[cat]}</span>
            <span>{cat}</span>
          </button>
        );
      })}
    </div>
  );
}
