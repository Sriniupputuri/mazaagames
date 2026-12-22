"use client";

import { useEffect, useState } from "react";
import { siteUrl } from "@mazaa/shared/lib/urls";
import Link from "next/link";
import Image from "next/image";
import { Icon } from "@iconify/react";
import { api } from "@mazaa/shared/lib/api";
import { AdminStats } from "@mazaa/shared/types";
import { useAuth } from "@mazaa/shared/contexts/AuthContext";
import { getCategoryMeta } from "@mazaa/shared/data/categoryContent";
import { CheckSummaryBadge, Spinner, StatusBadge } from "@mazaa/shared/components/dev/ui";

const cardStyle = { background: "var(--p-card)", border: "1px solid var(--p-card-border)", boxShadow: "var(--p-card-shadow)" };

function timeAgo(d?: string) {
  if (!d) return "";
  const s = Math.max(1, Math.round((Date.now() - new Date(d).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const days = Math.round(h / 24);
  return days < 30 ? `${days} d ago` : new Date(d).toLocaleDateString();
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function Panel({ title, icon, action, children, className = "" }: {
  title: string; icon: string; action?: React.ReactNode; children: React.ReactNode; className?: string;
}) {
  return (
    <section className={`panel-card rounded-2xl p-5 flex flex-col ${className}`} style={cardStyle}>
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 className="flex items-center gap-2 text-base font-extrabold" style={{ color: "var(--p-text)" }}>
          <Icon icon={icon} width={22} height={22} /> {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function PanelLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="text-xs font-bold hover:underline whitespace-nowrap" style={{ color: "#ffa726" }}>
      {children}
    </Link>
  );
}

function StatTile({ icon, label, value, sub, subTone = "muted", href }: {
  icon: string; label: string; value: number; sub?: string; subTone?: "muted" | "good" | "attention"; href?: string;
}) {
  const body = (
    <div className="panel-card rounded-2xl p-4 h-full flex items-center gap-4 transition-transform hover:-translate-y-0.5" style={cardStyle}>
      <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0" style={{ background: "rgba(255,152,0,0.14)", border: "1px solid rgba(255,152,0,0.25)" }}>
        <Icon icon={icon} width={28} height={28} />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-extrabold uppercase tracking-widest" style={{ color: "var(--p-text-3)" }}>{label}</p>
        <p className="text-2xl font-extrabold leading-tight" style={{ color: "var(--p-text)" }}>{value.toLocaleString()}</p>
        {sub && (
          <p className="text-xs font-semibold truncate" style={{ color: subTone === "good" ? "var(--p-green)" : subTone === "attention" ? "#ffa726" : "var(--p-text-4)" }}>
            {sub}
          </p>
        )}
      </div>
    </div>
  );
  return href ? <Link href={href} className="block">{body}</Link> : body;
}

// Single-series horizontal bars: one hue, value at the bar end, per-row hover detail.
function CategoryBars({ rows }: { rows: { category: string; plays: number; games: number }[] }) {
  const [hover, setHover] = useState<string | null>(null);
  const max = Math.max(1, ...rows.map((r) => r.plays));
  if (!rows.length) return <Empty text="No games yet." />;
  return (
    <ul className="space-y-1" role="list" aria-label="Plays by category">
      {rows.slice(0, 8).map((r) => {
        const meta = getCategoryMeta(r.category);
        const active = hover === r.category;
        return (
          <li
            key={r.category}
            onMouseEnter={() => setHover(r.category)}
            onMouseLeave={() => setHover(null)}
            className="rounded-lg px-2 py-1.5 transition-colors"
            style={{ background: active ? "var(--p-subtle)" : "transparent" }}
            title={`${r.category}: ${r.plays.toLocaleString()} plays across ${r.games} game${r.games === 1 ? "" : "s"}`}
          >
            <div className="flex items-center justify-between gap-2 text-xs font-bold mb-1">
              <span className="flex items-center gap-1.5 truncate" style={{ color: "var(--p-text-2)" }}>
                {meta?.icon && <Icon icon={meta.icon} width={16} height={16} />} {r.category}
              </span>
              <span style={{ color: "var(--p-text)" }}>
                {active ? `${r.plays.toLocaleString()} plays · ${r.games} game${r.games === 1 ? "" : "s"}` : r.plays.toLocaleString()}
              </span>
            </div>
            <div className="h-2 rounded-full overflow-hidden" style={{ background: "var(--p-subtle-2)" }}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.max(2, (r.plays / max) * 100)}%`, background: "#ff9800" }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function Empty({ text, icon = "fluent-emoji:sparkles" }: { text: string; icon?: string }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-2 py-6 text-center">
      <Icon icon={icon} width={36} height={36} />
      <p className="text-sm font-semibold" style={{ color: "var(--p-text-3)" }}>{text}</p>
    </div>
  );
}

const QUICK_LINKS = [
  { href: "/submissions", icon: "fluent-emoji:clipboard", title: "Submissions", desc: "Review developer games" },
  { href: "/games", icon: "fluent-emoji:joystick", title: "Games", desc: "Add, edit or remove games" },
  { href: "/categories", icon: "fluent-emoji:card-index-dividers", title: "Categories", desc: "Home page filter cards" },
  { href: "/users", icon: "fluent-emoji:busts-in-silhouette", title: "Users", desc: "Accounts and roles" },
];

export default function AdminDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.getAdminStats().then(setStats).catch((err) => setError(err.message));
  }, []);

  const pending = stats?.pendingSubmissions ?? 0;
  const today = new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="space-y-6">
      {/* Sticky header (desktop), same treatment as the submission review page */}
      <div
        className="md:sticky md:-top-8 z-20 md:-mx-8 md:-mt-8 md:px-8 md:pt-8 pb-4 flex items-end justify-between gap-4 flex-wrap"
        style={{ background: "rgba(255,248,244,0.86)", backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)", borderBottom: "1px solid rgba(22,0,66,0.08)" }}
      >
        <div>
          <p className="text-xs font-extrabold uppercase tracking-widest" style={{ color: "#ff9800" }}>{today}</p>
          <h1 className="text-2xl md:text-3xl font-extrabold" style={{ color: "var(--p-text)" }}>
            {greeting()}, {user?.username} 👋
          </h1>
          <p className="text-sm font-semibold" style={{ color: "var(--p-text-3)" }}>Here&apos;s what&apos;s happening on Mazaa Games.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Link
            href="/submissions"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold"
            style={{ background: "rgba(255,255,255,0.9)", color: "#160042", border: "1px solid rgba(22,0,66,0.1)" }}
          >
            <Icon icon="fluent-emoji:clipboard" width={18} height={18} />
            Review queue
            {pending > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold text-white" style={{ background: "#ff9800" }}>{pending}</span>
            )}
          </Link>
          {(stats?.openIssues ?? 0) > 0 && (
            <Link
              href="/issues"
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold"
              style={{ background: "rgba(255,255,255,0.9)", color: "#160042", border: "1px solid rgba(22,0,66,0.1)" }}
            >
              <Icon icon="fluent-emoji:warning" width={18} height={18} />
              Game issues
              <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold text-white" style={{ background: "#dc2626" }}>{stats!.openIssues}</span>
            </Link>
          )}
          <Link
            href="/games"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white"
            style={{ background: "linear-gradient(135deg,#ff9800,#ff2975)", boxShadow: "0 4px 16px rgba(255,152,0,0.3)" }}
          >
            + Add game
          </Link>
        </div>
      </div>

      {error && <p className="text-sm font-semibold" style={{ color: "var(--p-red)" }}>{error}</p>}

      {!stats && !error ? (
        <Spinner />
      ) : stats && (
        <>
          {/* Headline numbers */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
            <StatTile icon="fluent-emoji:fire" label="Total plays" value={stats.totalPlays} sub={`${(stats.totalLikes ?? 0).toLocaleString()} likes`} />
            <StatTile
              icon="fluent-emoji:joystick" label="Games" value={stats.totalGames} href="/games"
              sub={stats.newGames7d ? `+${stats.newGames7d} this week` : "No new games this week"} subTone={stats.newGames7d ? "good" : "muted"}
            />
            <StatTile
              icon="fluent-emoji:busts-in-silhouette" label="Users" value={stats.totalUsers} href="/users"
              sub={stats.newUsers7d ? `+${stats.newUsers7d} this week` : "No new users this week"} subTone={stats.newUsers7d ? "good" : "muted"}
            />
            <StatTile
              icon="fluent-emoji:hammer-and-wrench" label="Developers" value={stats.totalDevelopers ?? 0} href="/submissions"
              sub="Can submit games"
            />
            <StatTile icon="fluent-emoji:card-index-dividers" label="Categories" value={stats.totalCategories} href="/categories" sub="Home page filters" />
          </div>

          {/* Review queue + plays by category */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Panel
              title="Review queue" icon="fluent-emoji:clipboard" className="lg:col-span-2"
              action={<PanelLink href="/submissions">Open queue</PanelLink>}
            >
              {stats.queue?.length ? (
                <ul className="space-y-2">
                  {stats.queue.map((s) => {
                    const dev = typeof s.developer === "object" ? s.developer : null;
                    return (
                      <li key={s._id}>
                        <Link
                          href={`/submissions/${s._id}`}
                          className="flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-white/5"
                          style={{ background: "var(--p-subtle)" }}
                        >
                          <div className="w-20 aspect-video rounded-lg overflow-hidden relative shrink-0" style={{ background: "var(--p-subtle-2)" }}>
                            {s.thumbnail && <Image src={s.thumbnail} alt={s.title} fill unoptimized className="object-cover" />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-sm truncate" style={{ color: "var(--p-text)" }}>{s.title}</p>
                            <p className="text-xs truncate" style={{ color: "var(--p-text-3)" }}>
                              by {dev?.studioName || dev?.username} · submitted {timeAgo(s.submittedAt)}
                            </p>
                            <div className="flex gap-3 mt-0.5">
                              <CheckSummaryBadge status={s.build?.checkStatus} label="Build" />
                              <CheckSummaryBadge status={s.qa?.status} label="Dev test" />
                            </div>
                          </div>
                          <StatusBadge status={s.status} />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <Empty text="All caught up! No games are waiting for review." icon="fluent-emoji:party-popper" />
              )}
              <div className="mt-auto pt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(["changes_requested", "approved", "rejected", "draft"] as const).map((st) => {
                  const box = (
                    <>
                      <p className="text-lg font-extrabold" style={{ color: "var(--p-text)" }}>{stats.submissionCounts?.[st] ?? 0}</p>
                      <StatusBadge status={st} />
                    </>
                  );
                  const cls = "rounded-xl px-3 py-2 transition-colors";
                  const style = { border: "1px solid var(--p-card-border)" };
                  // Drafts aren't visible to moderators, so that box is a plain count
                  return st === "draft" ? (
                    <div key={st} className={cls} style={style} title="Games developers are still preparing">{box}</div>
                  ) : (
                    <Link key={st} href={`/submissions?status=${st}`} className={`${cls} hover:bg-white/5`} style={style}>{box}</Link>
                  );
                })}
              </div>
            </Panel>

            <Panel title="Plays by category" icon="fluent-emoji:bar-chart">
              <CategoryBars rows={stats.playsByCategory ?? []} />
            </Panel>
          </div>

          {/* Top games + newest users */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Panel
              title="Top games" icon="fluent-emoji:trophy" className="lg:col-span-2"
              action={<PanelLink href="/games">All games</PanelLink>}
            >
              {stats.topGames?.length ? (
                <ol className="space-y-1.5">
                  {stats.topGames.map((g, i) => (
                    <li key={g._id ?? g.slug}>
                      <a
                        href={siteUrl(`/games/${g.slug}`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-white/5"
                      >
                        <span
                          className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0"
                          style={{ background: i === 0 ? "#ff9800" : "var(--p-subtle-2)", color: i === 0 ? "#fff" : "var(--p-text-2)" }}
                        >
                          {i + 1}
                        </span>
                        <div className="w-14 aspect-video rounded-md overflow-hidden relative shrink-0" style={{ background: "var(--p-subtle-2)" }}>
                          {g.thumbnail && <Image src={g.thumbnail} alt={g.title} fill unoptimized className="object-cover" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold truncate" style={{ color: "var(--p-text)" }}>{g.title}</p>
                          <p className="text-xs" style={{ color: "var(--p-text-4)" }}>{g.category}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-extrabold" style={{ color: "var(--p-text)" }}>{g.plays.toLocaleString()}</p>
                          <p className="text-[11px] font-semibold" style={{ color: "var(--p-text-4)" }}>plays · 👍 {g.likes ?? 0}</p>
                        </div>
                      </a>
                    </li>
                  ))}
                </ol>
              ) : (
                <Empty text="No games yet." />
              )}
            </Panel>

            <Panel title="Newest users" icon="fluent-emoji:waving-hand" action={<PanelLink href="/users">All users</PanelLink>}>
              {stats.recentUsers?.length ? (
                <ul className="space-y-2">
                  {stats.recentUsers.map((u) => (
                    <li key={u._id} className="flex items-center gap-3">
                      <span
                        className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-extrabold text-white shrink-0"
                        style={{ background: "linear-gradient(135deg,#ff9800,#ff2975)" }}
                      >
                        {u.username[0]?.toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold truncate" style={{ color: "var(--p-text)" }}>{u.username}</p>
                        <p className="text-xs truncate" style={{ color: "var(--p-text-4)" }}>joined {timeAgo(u.createdAt)}</p>
                      </div>
                      <span
                        className="text-[11px] font-bold px-2 py-0.5 rounded-full capitalize shrink-0"
                        style={{
                          background: u.role === "admin" ? "rgba(251,191,36,0.18)" : u.role === "developer" ? "rgba(96,165,250,0.18)" : "var(--p-subtle-2)",
                          color: u.role === "admin" ? "var(--p-amber)" : u.role === "developer" ? "var(--p-blue)" : "var(--p-text-3)",
                        }}
                      >
                        {u.role}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty text="No users yet." />
              )}
            </Panel>
          </div>

          {/* Quick links */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {QUICK_LINKS.map((q) => (
              <Link
                key={q.href}
                href={q.href}
                className="panel-card rounded-2xl p-4 flex items-center gap-3 transition-transform hover:-translate-y-0.5"
                style={cardStyle}
              >
                <Icon icon={q.icon} width={30} height={30} className="shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-extrabold" style={{ color: "var(--p-text)" }}>{q.title}</p>
                  <p className="text-xs truncate" style={{ color: "var(--p-text-3)" }}>{q.desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
