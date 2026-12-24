import Link from "next/link";
import { Icon } from "@iconify/react";
import { CategoryMeta } from "@mazaa/shared/data/categoryContent";
import { Game } from "@mazaa/shared/types";
import { matches } from "./GenreRows";
import type { CategoryFilter } from "./CategorySection";

interface Props {
  activeMeta?: CategoryMeta;
  /** All games */
  games?: Game[];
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
        <Icon icon={icon} width="4.5rem" height="4.5rem" />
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

/* ─── mode tiles for the generic view: each opens its genre; those without games are left out ─── */

interface Mode { icon: string; heading: string; filter: CategoryFilter; desc: string }

const PLAY_MODES: Mode[] = [
  { icon: "fluent-emoji:people-hugging",      heading: "2 Player Games",     filter: { type: "tag", value: "1v1" }, desc: "Play side by side with a friend. No waiting, no matchmaking." },
  { icon: "fluent-emoji:trophy",              heading: "IO Games",           filter: { type: "tag", value: ".io" }, desc: "Compete online. Start small, grow stronger, outlast everyone else." },
  { icon: "fluent-emoji:video-game",          heading: "Multiplayer Games",  filter: { type: "tag", value: "multiplayer" }, desc: "Play with more than 2 players or against people around the world." },
];

const CHALLENGE_MODES: Mode[] = [
  { icon: "fluent-emoji:racing-car",          heading: "Car Games",          filter: { type: "category", value: "Racing" }, desc: "Drift, race, or stay on track when things get messy." },
  { icon: "fluent-emoji:pistol",              heading: "Shooting Games",     filter: { type: "category", value: "Shooting" }, desc: "Aim fast and survive long enough to win the round." },
  { icon: "fluent-emoji:soccer-ball",         heading: "Sports Games",       filter: { type: "category", value: "Sports" }, desc: "Basketball, soccer, football — every pass and tackle matters." },
  { icon: "fluent-emoji:puzzle-piece",        heading: "Puzzle Games",       filter: { type: "category", value: "Puzzle" }, desc: "Think before you move. Notice the pattern, use it to win." },
];

const RELAX_MODES: Mode[] = [
  { icon: "fluent-emoji:dress",               heading: "Dress Up Games",     filter: { type: "tag", value: "dress" }, desc: "Create outfits and switch styles until you find a look you love." },
  { icon: "fluent-emoji:pencil",              heading: "Drawing Games",      filter: { type: "tag", value: "drawing" }, desc: "Sketch, color, and unwind at your own pace." },
  { icon: "fluent-emoji:pizza",               heading: "Cooking Games",      filter: { type: "tag", value: "cooking" }, desc: "Run a busy restaurant or cook without any pressure." },
];

/** The tiles that have games, ready for ModeCard. */
function modeCards(modes: Mode[], games: Game[]) {
  return modes.flatMap(({ filter, ...m }) => {
    const count = games.filter((g) => matches(filter, g)).length;
    const href = `/?${new URLSearchParams({ [filter.type]: filter.value, label: m.heading })}`;
    return count ? [{ ...m, href, sub: formatGameCount(count) }] : [];
  });
}

/** A game's score, once it has one. */
function Score({ game }: { game: Game }) {
  if (!(game.rating > 0)) return null;
  return (
    <span className="flex items-center gap-1 text-sm font-bold" style={{ color: "#fbbf24" }}>
      <Icon icon="fluent-emoji:star" width="1rem" height="1rem" aria-hidden />
      {game.rating.toFixed(1)}
    </span>
  );
}

function formatGameCount(n: number): string {
  return `${n} game${n === 1 ? "" : "s"}`;
}

function truncate(s: string, max: number): string {
  const trimmed = s.trim();
  return trimmed.length <= max ? trimmed : `${trimmed.slice(0, max).trimEnd()}…`;
}

/* ─── Category-specific view ─── */

function CategoryView({ meta, games }: { meta: CategoryMeta; games: Game[] }) {
  const own = games.filter((g) => g.category === meta.category);
  const sorted = [...own].sort((a, b) => (b.plays ?? 0) - (a.plays ?? 0)).slice(0, 5);
  // Recommendations: only games that are on the site
  const byTitle = new Map(games.map((g) => [g.title.toLowerCase(), g]));
  const subSections = meta.subSections
    .map((sub) => ({ ...sub, games: sub.games.filter((e) => byTitle.has(e.title.toLowerCase())) }))
    .filter((sub) => sub.games.length > 0);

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

          {own.length > 0 && (
            <p className="text-sm leading-relaxed font-semibold" style={{ color: "rgba(255,255,255,0.6)" }}>
              Play{" "}
              <span className="font-extrabold" style={{ color: "#ff9800" }}>
                {own.length} free {own.length === 1 ? meta.label.toLowerCase().replace(/s$/, "") : meta.label.toLowerCase()}
              </span>{" "}
              on Mazaa Games. Just don&apos;t be surprised when &ldquo;one more game&rdquo; turns into ten!
            </p>
          )}
        </div>

        {/* Big icon */}
        <div className="shrink-0 flex items-center justify-center w-full lg:w-48 xl:w-56">
          <Icon icon={meta.icon} width="11.25rem" height="11.25rem" />
        </div>
      </div>

      {/* Most popular games */}
      {sorted.length > 0 && (
        <div>
          <h2 className="text-xl font-extrabold mb-1" style={{ color: "#fff7ed" }}>
            Most popular {meta.label.toLowerCase()} on Mazaa Games
          </h2>
          <p className="text-sm mb-5" style={{ color: "rgba(255,255,255,0.45)" }}>
            The most played right now.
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
                <Score game={g} />
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Sub-sections */}
      {subSections.map((sub) => (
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
                <Link
                  href={`/games/${byTitle.get(entry.title.toLowerCase())!.slug}`}
                  className="text-sm font-bold hover:underline"
                  style={{ color: "#ffa726" }}
                >
                  {entry.title}
                </Link>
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
    .sort((a, b) => (b.plays ?? 0) - (a.plays ?? 0))
    .slice(0, 5);
  const picks = games.filter((g) => g.featured).slice(0, 5);
  const playModes = modeCards(PLAY_MODES, games);
  const challengeModes = modeCards(CHALLENGE_MODES, games);
  const relaxModes = modeCards(RELAX_MODES, games);

  return (
    <div className="space-y-16">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Icon icon="fluent-emoji:fire" width="2rem" height="2rem" />
            <SectionHeading>Top free games</SectionHeading>
          </div>
          <p className="text-sm mb-6" style={{ color: "rgba(255,255,255,0.45)" }}>
            The most played games on Mazaa Games right now.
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
                  <Score game={g} />
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm" style={{ color: "rgba(255,255,255,0.4)" }}>No games yet.</p>
          )}
        </div>

        {picks.length > 0 && (
          <div>
            <div className="flex items-center gap-3 mb-2">
              <Icon icon="fluent-emoji:joystick" width="2rem" height="2rem" />
              <SectionHeading>Featured games</SectionHeading>
            </div>
            <p className="text-sm mb-6" style={{ color: "rgba(255,255,255,0.45)" }}>
              Games picked by the Mazaa Games team.
            </p>
            <ul className="space-y-4">
              {picks.map((g) => (
                <li key={g.slug}>
                  <Link href={`/games/${g.slug}`} className="font-bold text-sm mb-0.5 hover:underline inline-block" style={{ color: "#ffa726" }}>
                    {g.title}:
                  </Link>
                  <p className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.5)" }}>{truncate(g.description, 140)}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {playModes.length > 0 && (
        <div>
          <div className="mb-2"><OrangeLabel>Multiplayer</OrangeLabel></div>
          <div className="flex items-center gap-3 mb-3">
            <Icon icon="fluent-emoji:busts-in-silhouette" width="2.25rem" height="2.25rem" />
            <SectionHeading>Play with friends and others</SectionHeading>
          </div>
          <p className="text-sm mb-8 max-w-2xl" style={{ color: "rgba(255,255,255,0.45)" }}>
            Grab a friend, set up a private room, or compete against players from around the world!
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {playModes.map((m) => <ModeCard key={m.heading} {...m} />)}
          </div>
        </div>
      )}

      {challengeModes.length > 0 && (
        <div>
          <div className="mb-2"><OrangeLabel>Skill</OrangeLabel></div>
          <div className="flex items-center gap-3 mb-3">
            <Icon icon="fluent-emoji:flexed-biceps" width="2.25rem" height="2.25rem" />
            <SectionHeading>Challenge yourself</SectionHeading>
          </div>
          <p className="text-sm mb-8 max-w-2xl" style={{ color: "rgba(255,255,255,0.45)" }}>
            Do you have what it takes? These games will test your driving, shooting skills and much more.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {challengeModes.map((m) => <ModeCard key={m.heading} {...m} />)}
          </div>
        </div>
      )}

      {relaxModes.length > 0 && (
        <div>
          <div className="mb-2"><OrangeLabel>Chill</OrangeLabel></div>
          <div className="flex items-center gap-3 mb-3">
            <Icon icon="fluent-emoji:couch-and-lamp" width="2.25rem" height="2.25rem" />
            <SectionHeading>Games to relax</SectionHeading>
          </div>
          <p className="text-sm mb-8 max-w-2xl" style={{ color: "rgba(255,255,255,0.45)" }}>
            No timer, no competition — just games where you can let your creativity flourish.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {relaxModes.map((m) => <ModeCard key={m.heading} {...m} />)}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Root export ─── */

export default function AboutSection({ activeMeta, games = [] }: Props) {
  return (
    <section className="w-full px-4 md:px-6 lg:px-8 py-6">
      <div
        className="px-8 md:px-12 lg:px-16 py-16 rounded-3xl space-y-0"
        style={{
          background: "#3b1f78",
          border: "1px solid rgba(255,255,255,0.07)",
        }}
      >
        {activeMeta ? (
          <CategoryView meta={activeMeta} games={games} />
        ) : (
          <GenericView games={games} />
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
            <Icon icon="fluent-emoji:video-game" width="2.25rem" height="2.25rem" />
            <h2 className="text-2xl md:text-3xl font-extrabold" style={{ color: "#fff7ed" }}>
              What is Mazaa Games?
            </h2>
          </div>
          <div className="space-y-3 max-w-3xl">
            <p className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.55)" }}>
              Mazaa Games is a platform where you can play free online games instantly in your browser. No installs, no downloads — just click and play on any device.
            </p>
            <p className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.55)" }}>
              Every game is tested and chosen to make sure it&apos;s worth your time.
            </p>
          </div>
          <div className="mt-6">
            <Link
              href="/"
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
