import Link from "next/link";
import { Icon } from "@iconify/react";
import { CategoryMeta } from "@mazaa/shared/data/categoryContent";
import { Game } from "@mazaa/shared/types";

interface Props {
  activeMeta?: CategoryMeta;
  topGames?: Game[];
  allGames?: Game[];
}

/* ─── shared primitives ─── */

function OrangeLabel({ children }: { children: React.ReactNode }) {
  return (
    <span
      className="text-xs font-extrabold tracking-widest uppercase px-2 py-0.5 rounded-full"
      style={{ background: "rgba(255,152,0,0.18)", color: "#ff9800" }}
    >
      {children}
    </span>
  );
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-2xl md:text-3xl font-extrabold" style={{ color: "#fff7ed" }}>
      {children}
    </h2>
  );
}

function ModeCard({
  icon, heading, sub, desc, href,
}: {
  icon: string; heading: string; sub: string; desc: string; href: string;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-4 rounded-2xl p-4 h-full transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
      style={{
        background: "rgba(255,255,255,0.06)",
        border: "1px solid rgba(255,255,255,0.09)",
      }}
    >
      <div className="shrink-0">
        <Icon icon={icon} width={72} height={72} />
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-2 mb-1 flex-wrap">
          <p className="font-bold text-sm leading-tight" style={{ color: "#fff7ed" }}>{heading}</p>
          <OrangeLabel>{sub}</OrangeLabel>
        </div>
        <p className="text-xs leading-relaxed" style={{ color: "rgba(255,255,255,0.45)" }}>{desc}</p>
      </div>
    </Link>
  );
}

/* ─── mode tile data for generic view — counts computed live from real games ─── */

const PLAY_MODES = [
  { icon: "fluent-emoji:people-hugging",      heading: "2 Player Games",     category: "Sports", desc: "Play side by side with a friend. No waiting, no matchmaking.", href: "/games?category=Sports" },
  { icon: "fluent-emoji:trophy",              heading: "IO Games",            category: "Action", desc: "Compete online. Start small, grow stronger, outlast everyone else.", href: "/games?category=Action" },
  { icon: "fluent-emoji:video-game",          heading: "Multiplayer Games",   category: "Action", desc: "Play with more than 2 players or against people around the world.", href: "/games?category=Action" },
];

const CHALLENGE_MODES = [
  { icon: "fluent-emoji:racing-car",          heading: "Car Games",           category: "Racing", desc: "Drift, race, or stay on track when things get messy.", href: "/games?category=Racing" },
  { icon: "fluent-emoji:pistol",              heading: "Shooting Games",      category: "Shooting", desc: "Aim fast and survive long enough to win the round.", href: "/games?category=Shooting" },
  { icon: "fluent-emoji:soccer-ball",         heading: "Sports Games",        category: "Sports", desc: "Basketball, soccer, football — every pass and tackle matters.", href: "/games?category=Sports" },
  { icon: "fluent-emoji:puzzle-piece",        heading: "Puzzle Games",        category: "Puzzle", desc: "Think before you move. Notice the pattern, use it to win.", href: "/games?category=Puzzle" },
];

const RELAX_MODES = [
  { icon: "fluent-emoji:dress",               heading: "Dress Up Games",      category: undefined, desc: "Create outfits and switch styles until you find a look you love.", href: "/games" },
  { icon: "fluent-emoji:pencil",              heading: "Drawing Games",       category: undefined, desc: "Sketch, color, and unwind at your own pace.", href: "/games" },
  { icon: "fluent-emoji:pizza",               heading: "Cooking Games",       category: undefined, desc: "Run a busy restaurant or cook without any pressure.", href: "/games" },
];

function countForCategory(games: Game[], category?: string): number {
  return category ? games.filter((g) => g.category === category).length : games.length;
}

function formatGameCount(n: number): string {
  return `${n} game${n === 1 ? "" : "s"}`;
}

function truncate(s: string, max: number): string {
  const trimmed = s.trim();
  return trimmed.length <= max ? trimmed : `${trimmed.slice(0, max).trimEnd()}…`;
}

/* ─── Category-specific view ─── */

function CategoryView({ meta, topGames }: { meta: CategoryMeta; topGames: Game[] }) {
  const sorted = [...topGames].sort((a, b) => b.rating - a.rating).slice(0, 5);

  return (
    <div className="space-y-14">
      {/* Hero */}
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        <div className="flex-1 space-y-4">
          {/* Breadcrumb */}
          <p className="text-xs font-bold tracking-widest uppercase" style={{ color: "rgba(255,255,255,0.35)" }}>
            Games &rsaquo; {meta.label}
          </p>

          <h1 className="text-3xl md:text-4xl font-extrabold" style={{ color: "#fff7ed" }}>
            {meta.label}
          </h1>

          {meta.description.map((p, i) => (
            <p key={i} className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.6)" }}>
              {p}
            </p>
          ))}

          <p className="text-sm leading-relaxed font-semibold" style={{ color: "rgba(255,255,255,0.6)" }}>
            Play{" "}
            <span className="font-extrabold" style={{ color: "#ff9800" }}>
              {meta.playCount} free {meta.label.toLowerCase()}
            </span>{" "}
            on Mazaa Games with types like {meta.gameTypes}. Just don&apos;t be surprised when &ldquo;one more game&rdquo; turns into ten!
          </p>
        </div>

        {/* Big icon */}
        <div className="shrink-0 flex items-center justify-center w-full lg:w-48 xl:w-56">
          <Icon icon={meta.icon} width={180} height={180} />
        </div>
      </div>

      {/* Most popular games */}
      {sorted.length > 0 && (
        <div>
          <h2 className="text-xl font-extrabold mb-1" style={{ color: "#fff7ed" }}>
            Most popular {meta.label.toLowerCase()} on Mazaa Games
          </h2>
          <p className="text-sm mb-5" style={{ color: "rgba(255,255,255,0.45)" }}>
            Here are the <strong style={{ color: "#fff7ed" }}>{sorted.length} most popular {meta.label.toLowerCase()}</strong> right now.
          </p>
          <ul className="space-y-2">
            {sorted.map((g) => (
              <li key={g.slug} className="flex items-center gap-3">
                <span style={{ color: "#ff9800" }} className="text-sm">•</span>
                <Link
                  href={`/games/${g.slug}`}
                  className="text-sm font-bold hover:underline"
                  style={{ color: "#ffa726" }}
                >
                  {g.title}
                </Link>
                <span className="text-sm" style={{ color: "rgba(255,255,255,0.45)" }}>
                  - {g.rating.toFixed(1)}
                </span>
                <Icon icon="fluent-emoji:star" width={14} height={14} />
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Sub-sections */}
      {meta.subSections.map((sub) => (
        <div key={sub.title}>
          <h2 className="text-xl font-extrabold mb-2" style={{ color: "#fff7ed" }}>
            {sub.title}
          </h2>
          <p className="text-sm mb-5" style={{ color: "rgba(255,255,255,0.5)" }}>
            {sub.description}
          </p>

          {/* Table */}
          <div
            className="rounded-2xl overflow-hidden"
            style={{ border: "1px solid rgba(255,255,255,0.08)" }}
          >
            {/* Header */}
            <div
              className="grid grid-cols-2 px-5 py-3 text-xs font-extrabold tracking-widest uppercase"
              style={{ background: "rgba(255,255,255,0.05)", color: "rgba(255,255,255,0.35)" }}
            >
              <span>Game</span>
              <span>Reason</span>
            </div>
            {/* Rows */}
            {sub.games.map((entry, i) => (
              <div
                key={entry.title}
                className="grid grid-cols-2 px-5 py-4 gap-4"
                style={{
                  borderTop: i === 0 ? undefined : "1px solid rgba(255,255,255,0.05)",
                  background: i % 2 === 0 ? "rgba(255,255,255,0.02)" : "transparent",
                }}
              >
                <span className="text-sm font-bold" style={{ color: "#ffa726" }}>
                  {entry.title}
                </span>
                <span className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.5)" }}>
                  {entry.reason}
                </span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ─── Generic view ─── */

function GenericView({ games }: { games: Game[] }) {
  const trending = [...games]
    .sort((a, b) => (b.plays ?? 0) - (a.plays ?? 0) || b.rating - a.rating)
    .slice(0, 5);
  const exclusives = games.filter((g) => g.featured).slice(0, 5);

  return (
    <div className="space-y-16">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Icon icon="fluent-emoji:fire" width={32} height={32} />
            <SectionHeading>Top free games</SectionHeading>
          </div>
          <p className="text-sm mb-6" style={{ color: "rgba(255,255,255,0.45)" }}>
            The 5 top trending games right now, based on live play stats.
          </p>
          {trending.length > 0 ? (
            <ol className="space-y-3">
              {trending.map((g, i) => (
                <li
                  key={g.slug}
                  className="flex items-center gap-4 rounded-xl px-4 py-3 transition-colors hover:bg-white/5"
                  style={{ border: "1px solid rgba(255,255,255,0.06)" }}
                >
                  <span
                    className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0"
                    style={{ background: i === 0 ? "#ff9800" : "rgba(255,255,255,0.1)", color: i === 0 ? "#fff" : "rgba(255,255,255,0.5)" }}
                  >
                    {i + 1}
                  </span>
                  <Link href={`/games/${g.slug}`} className="flex-1 font-semibold text-sm hover:underline" style={{ color: "#fff7ed" }}>
                    {g.title}
                  </Link>
                  <div className="flex items-center gap-1">
                    <Icon icon="fluent-emoji:star" width={16} height={16} />
                    <span className="text-sm font-bold" style={{ color: "#fbbf24" }}>{g.rating.toFixed(1)}</span>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm" style={{ color: "rgba(255,255,255,0.4)" }}>No games yet.</p>
          )}
        </div>

        <div>
          <div className="flex items-center gap-3 mb-2">
            <Icon icon="fluent-emoji:joystick" width={32} height={32} />
            <SectionHeading>Exclusive games</SectionHeading>
          </div>
          <p className="text-sm mb-6" style={{ color: "rgba(255,255,255,0.45)" }}>
            Original browser games you won&apos;t find anywhere else.
          </p>
          {exclusives.length > 0 ? (
            <ul className="space-y-4">
              {exclusives.map((g) => (
                <li key={g.slug}>
                  <Link href={`/games/${g.slug}`} className="font-bold text-sm mb-0.5 hover:underline inline-block" style={{ color: "#ffa726" }}>
                    {g.title}:
                  </Link>
                  <p className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.5)" }}>{truncate(g.description, 140)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm" style={{ color: "rgba(255,255,255,0.4)" }}>
              No games marked as Featured yet — toggle &ldquo;Featured&rdquo; on a game in the admin panel to showcase it here.
            </p>
          )}
        </div>
      </div>

      <div>
        <div className="mb-2"><OrangeLabel>Multiplayer</OrangeLabel></div>
        <div className="flex items-center gap-3 mb-3">
          <Icon icon="fluent-emoji:busts-in-silhouette" width={36} height={36} />
          <SectionHeading>Play with friends and others</SectionHeading>
        </div>
        <p className="text-sm mb-8 max-w-2xl" style={{ color: "rgba(255,255,255,0.45)" }}>
          Grab a friend, set up a private room, or compete against players from around the world!
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {PLAY_MODES.map((m) => (
            <ModeCard key={m.heading} icon={m.icon} heading={m.heading} desc={m.desc} href={m.href} sub={formatGameCount(countForCategory(games, m.category))} />
          ))}
        </div>
      </div>

      <div>
        <div className="mb-2"><OrangeLabel>Skill</OrangeLabel></div>
        <div className="flex items-center gap-3 mb-3">
          <Icon icon="fluent-emoji:flexed-biceps" width={36} height={36} />
          <SectionHeading>Challenge yourself</SectionHeading>
        </div>
        <p className="text-sm mb-8 max-w-2xl" style={{ color: "rgba(255,255,255,0.45)" }}>
          Do you have what it takes? These games will test your driving, shooting skills and much more.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CHALLENGE_MODES.map((m) => (
            <ModeCard key={m.heading} icon={m.icon} heading={m.heading} desc={m.desc} href={m.href} sub={formatGameCount(countForCategory(games, m.category))} />
          ))}
        </div>
      </div>

      <div>
        <div className="mb-2"><OrangeLabel>Chill</OrangeLabel></div>
        <div className="flex items-center gap-3 mb-3">
          <Icon icon="fluent-emoji:couch-and-lamp" width={36} height={36} />
          <SectionHeading>Games to relax</SectionHeading>
        </div>
        <p className="text-sm mb-8 max-w-2xl" style={{ color: "rgba(255,255,255,0.45)" }}>
          No timer, no competition — just games where you can let your creativity flourish.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {RELAX_MODES.map((m) => (
            <ModeCard key={m.heading} icon={m.icon} heading={m.heading} desc={m.desc} href={m.href} sub={formatGameCount(countForCategory(games, m.category))} />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── Root export ─── */

export default function AboutSection({ activeMeta, topGames = [], allGames = [] }: Props) {
  return (
    <section className="w-full py-6 px-4 md:px-10 lg:px-16 xl:px-20">
      <div
        className="max-w-screen-2xl mx-auto px-8 md:px-12 lg:px-16 py-16 rounded-3xl space-y-0"
        style={{
          background: "#3b1f78",
          border: "1px solid rgba(255,255,255,0.07)",
        }}
      >
        {activeMeta ? (
          <CategoryView meta={activeMeta} topGames={topGames} />
        ) : (
          <GenericView games={allGames} />
        )}

        {/* What is Mazaa Games — always visible */}
        <div
          className="rounded-2xl p-8 md:p-10 mt-16"
          style={{
            background: "rgba(255,152,0,0.07)",
            border: "1px solid rgba(255,152,0,0.18)",
          }}
        >
          <div className="mb-3"><OrangeLabel>About us</OrangeLabel></div>
          <div className="flex items-center gap-3 mb-4">
            <Icon icon="fluent-emoji:video-game" width={36} height={36} />
            <h2 className="text-2xl md:text-3xl font-extrabold" style={{ color: "#fff7ed" }}>
              What is Mazaa Games?
            </h2>
          </div>
          <div className="space-y-3 max-w-3xl">
            <p className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.55)" }}>
              Mazaa Games is a platform where you can play free online games instantly in your browser. No installs, no downloads — just click and play on any device.
            </p>
            <p className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.55)" }}>
              Every game is tested and chosen to make sure it&apos;s worth your time. Each month, over{" "}
              <span style={{ color: "#ff9800" }} className="font-bold">100 million players</span>{" "}
              join to play, share, and find fun games on the web.
            </p>
          </div>
          <div className="mt-6">
            <Link
              href="/games"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold transition-all duration-200 hover:-translate-y-0.5"
              style={{ background: "linear-gradient(135deg,#ff9800,#ff2975)", color: "#fff", boxShadow: "0 4px 16px rgba(255,152,0,0.3)" }}
            >
              Browse all games →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
