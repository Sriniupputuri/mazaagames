"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Icon } from "@iconify/react";
import { api } from "@mazaa/shared/lib/api";
import { GamesSummary, Submission, SubmissionStatus } from "@mazaa/shared/types";
import { useAuth } from "@mazaa/shared/contexts/AuthContext";
import { formatMoney } from "@mazaa/shared/data/earnings";
import Sparkline from "@/components/stats/Sparkline";
import { STATUS_META } from "@mazaa/shared/components/dev/ui";

const STEPS = [
  { icon: "lucide:file-text", title: "Add game details", body: "Title, description, controls, category, devices and a thumbnail." },
  { icon: "lucide:upload", title: "Upload the ZIP", body: "index.html at the root, max 300 MB. Automated checks run instantly." },
  { icon: "lucide:monitor-smartphone", title: "Test the game", body: "Play it in the QA tool on desktop and phone sizes. Errors are captured live." },
  { icon: "lucide:list-checks", title: "Self-check & submit", body: "Confirm the checklist and send it to moderation." },
  { icon: "lucide:message-square", title: "Moderation", body: "A moderator reviews it and replies in the chat: approve, or request changes." },
  { icon: "lucide:rocket", title: "Live", body: "Approved games are published on Mazaa Games under your studio name." },
];

type Filter = "all" | "draft" | "moderation" | "changes" | "live";
const FILTERS: { id: Filter; label: string; has: (s: SubmissionStatus) => boolean }[] = [
  { id: "all", label: "All", has: () => true },
  { id: "live", label: "Live", has: (s) => s === "approved" },
  { id: "moderation", label: "In moderation", has: (s) => s === "submitted" || s === "in_review" },
  { id: "changes", label: "Needs changes", has: (s) => s === "changes_requested" || s === "rejected" },
  { id: "draft", label: "Drafts", has: (s) => s === "draft" },
];

type Sort = "updated" | "title" | "plays";

// null: the game was live, but an admin has deleted it
const liveGame = (s: Submission) => (s.game && typeof s.game === "object" ? s.game : null);
const plays = (s: Submission) => liveGame(s)?.plays ?? 0;

function timeAgo(d: string) {
  const sec = Math.max(0, (Date.now() - new Date(d).getTime()) / 1000);
  const steps: [number, string][] = [[60, "s"], [60, "m"], [24, "h"], [30, "d"], [12, "mo"]];
  let v = sec;
  for (const [n, unit] of steps) {
    if (v < n) return unit === "s" ? "just now" : `${Math.floor(v)}${unit} ago`;
    v /= n;
  }
  return `${Math.floor(v)}y ago`;
}

export default function DeveloperDashboard() {
  const { user } = useAuth();
  const reduce = useReducedMotion();
  const [subs, setSubs] = useState<Submission[] | null>(null);
  const [summary, setSummary] = useState<GamesSummary>({});
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("updated");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    api.mySubmissions().then(setSubs).catch((e) => setLoadError(e.message));
    // The graphs and earnings are extra: without them the list still works
    api.myGamesSummary().then(setSummary).catch(() => {});
  }, []);

  const counts = useMemo(() => {
    const c = Object.fromEntries(FILTERS.map((f) => [f.id, 0])) as Record<Filter, number>;
    subs?.forEach((s) => FILTERS.forEach((f) => f.has(s.status) && c[f.id]++));
    return c;
  }, [subs]);

  const totalPlays = subs?.reduce((n, s) => n + plays(s), 0) ?? 0;

  const rows = useMemo(() => {
    if (!subs) return [];
    const q = query.trim().toLowerCase();
    const f = FILTERS.find((x) => x.id === filter)!;
    return subs
      .filter((s) => f.has(s.status) && (!q || s.title.toLowerCase().includes(q)))
      .sort((a, b) =>
        sort === "title" ? a.title.localeCompare(b.title)
        : sort === "plays" ? plays(b) - plays(a)
        : new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [subs, query, filter, sort]);

  const needsAttention = subs?.find((s) => s.status === "changes_requested");

  return (
    <div className="space-y-8">
      {/* Heading */}
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">My Games</h1>
          <p className="dev-mono text-[13px] mt-2" style={{ color: "var(--p-text-3)" }}>
            {user?.studioName || user?.username} · {subs ? `${subs.length} game${subs.length === 1 ? "" : "s"}` : "loading…"}
          </p>
        </div>
        <button
          onClick={() => setAdding(true)}
          className="inline-flex items-center gap-2 h-12 px-6 rounded-full text-[15px] font-bold cursor-pointer transition-transform active:scale-[0.97]"
          style={{ background: "var(--dev-accent)", color: "#1a0a00" }}
        >
          <Icon icon="lucide:plus" width={18} /> Add game
        </button>
      </div>

      {/* Attention banner */}
      {needsAttention && (
        <Link
          href={`/submissions/${needsAttention._id}`}
          className="flex items-center gap-4 rounded-2xl p-4 sm:p-5 transition-colors hover:brightness-110"
          style={{ background: "rgba(251,191,36,0.08)", border: "1px solid rgba(251,191,36,0.3)" }}
        >
          <span className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{ background: "rgba(251,191,36,0.18)", color: "var(--p-amber)" }}>
            <Icon icon="lucide:message-square-warning" width={22} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-bold">A moderator asked for changes</p>
            <p className="dev-mono text-[12px] truncate" style={{ color: "var(--p-text-3)" }}>
              {needsAttention.title}: read the messages, fix the issues and submit again.
            </p>
          </div>
          <Icon icon="lucide:arrow-right" width={20} className="shrink-0" style={{ color: "var(--p-amber)" }} />
        </Link>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Total plays", value: totalPlays.toLocaleString(), icon: "lucide:play", color: "var(--p-text)" },
          { label: "Live", value: counts.live, icon: "lucide:radio", color: "var(--p-green)" },
          { label: "In moderation", value: counts.moderation, icon: "lucide:hourglass", color: "var(--p-blue)" },
          { label: "Needs changes", value: counts.changes, icon: "lucide:wrench", color: "var(--p-amber)" },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl p-4 sm:p-5" style={{ background: "var(--p-card)", border: "1px solid var(--p-card-border)" }}>
            <div className="dev-mono flex items-center gap-2 text-[11px] uppercase tracking-wider" style={{ color: "var(--p-faint)" }}>
              <Icon icon={s.icon} width={14} style={{ color: s.color }} /> {s.label}
            </div>
            <p className="text-3xl font-extrabold mt-2 tabular-nums" style={{ color: s.color }}>
              {subs ? s.value : <span className="inline-block w-10 h-7 rounded-md animate-pulse" style={{ background: "var(--p-subtle-2)" }} />}
            </p>
          </div>
        ))}
      </div>

      {loadError && (
        <p className="rounded-xl px-4 py-3 text-sm" style={{ background: "rgba(248,113,113,0.1)", color: "var(--p-red)" }}>
          Could not load your games: {loadError}
        </p>
      )}

      {subs && subs.length === 0 ? (
        <EmptyState onAdd={() => setAdding(true)} />
      ) : (
        <section className="space-y-4">
          {/* Search + filters */}
          <div className="relative">
            <Icon icon="lucide:search" width={18} className="absolute left-5 top-1/2 -translate-y-1/2" style={{ color: "var(--p-faint)" }} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search games…"
              aria-label="Search games"
              className="w-full h-13 pl-13 pr-5 rounded-full text-[15px] outline-none"
              style={{ background: "var(--p-field)", border: "1px solid var(--p-input-border)", color: "var(--p-input-text)" }}
            />
          </div>
          <div className="dev-mono flex gap-2 overflow-x-auto pb-1 text-[12px]">
            {FILTERS.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  onClick={() => setFilter(f.id)}
                  className="shrink-0 h-9 px-4 rounded-full cursor-pointer transition-colors inline-flex items-center gap-2"
                  style={active
                    ? { background: "rgba(255,152,0,0.14)", color: "var(--dev-accent)", border: "1px solid rgba(255,152,0,0.45)" }
                    : { background: "transparent", color: "var(--p-text-3)", border: "1px solid var(--p-card-border)" }}
                >
                  {f.label}
                  <span className="tabular-nums opacity-70">{counts[f.id]}</span>
                </button>
              );
            })}
          </div>

          {/* Table */}
          <div>
            <div className="dev-mono hidden md:grid grid-cols-[1fr_60px_80px_130px_44px] lg:grid-cols-[1fr_140px_150px_80px_170px_44px] gap-4 items-center px-4 pb-3 text-[11px] uppercase tracking-wider"
              style={{ color: "var(--p-faint)", borderBottom: "1px solid var(--p-card-border)" }}>
              <span className="flex items-center gap-1.5">
                Game ·
                <SortBtn active={sort === "title"} onClick={() => setSort("title")}>Title</SortBtn>
                <SortBtn active={sort === "updated"} onClick={() => setSort("updated")}>Updated</SortBtn>
              </span>
              <span className="hidden lg:block">Checks</span>
              <SortBtn active={sort === "plays"} onClick={() => setSort("plays")} className="justify-self-end">Plays</SortBtn>
              <span className="text-right">Earned</span>
              <span>Status</span>
              <span />
            </div>

            {subs === null ? (
              [0, 1, 2].map((i) => (
                <div key={i} className="flex items-center gap-4 px-4 py-4" style={{ borderBottom: "1px solid var(--p-card-border)" }}>
                  <div className="w-24 aspect-video rounded-xl animate-pulse" style={{ background: "var(--p-subtle-2)" }} />
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-40 rounded animate-pulse" style={{ background: "var(--p-subtle-2)" }} />
                    <div className="h-3 w-24 rounded animate-pulse" style={{ background: "var(--p-subtle)" }} />
                  </div>
                </div>
              ))
            ) : rows.length === 0 ? (
              <div className="py-14 text-center">
                <p className="font-bold">No games match</p>
                <p className="dev-mono text-[12px] mt-1" style={{ color: "var(--p-text-3)" }}>Try another search or filter.</p>
              </div>
            ) : (
              <AnimatePresence initial={false}>
                {rows.map((s, i) => (
                  <motion.div
                    key={s._id}
                    layout={!reduce}
                    initial={reduce ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ type: "spring", stiffness: 420, damping: 36, delay: reduce ? 0 : Math.min(i, 8) * 0.03 }}
                  >
                    <GameRow s={s} summary={summary[liveGame(s)?._id ?? ""]} />
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>
        </section>
      )}

      <AnimatePresence>{adding && <AddGameDialog onClose={() => setAdding(false)} />}</AnimatePresence>
    </div>
  );
}

function SortBtn({ active, onClick, children, className = "" }: { active: boolean; onClick: () => void; children: React.ReactNode; className?: string }) {
  return (
    <button onClick={onClick} className={`inline-flex items-center gap-1 uppercase cursor-pointer ${className}`}
      style={{ color: active ? "var(--p-text)" : "var(--p-faint)", fontWeight: active ? 700 : 400 }}>
      {children}
      {active && <Icon icon="lucide:chevron-down" width={13} />}
    </button>
  );
}

const CHECK = {
  pass: { icon: "lucide:check", color: "var(--p-green)" },
  warn: { icon: "lucide:triangle-alert", color: "var(--p-amber)" },
  fail: { icon: "lucide:x", color: "var(--p-red)" },
} as const;

function CheckPill({ label, status }: { label: string; status?: "pass" | "warn" | "fail" }) {
  const m = status ? CHECK[status] : null;
  return (
    <span className="dev-mono inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-md"
      title={`${label}: ${status ?? "not run yet"}`}
      style={{ color: m?.color ?? "var(--p-text-4)", background: "var(--p-subtle)" }}>
      <Icon icon={m?.icon ?? "lucide:minus"} width={12} /> {label}
    </span>
  );
}

function GameRow({ s, summary }: { s: Submission; summary?: GamesSummary[string] }) {
  const meta = STATUS_META[s.status];
  const live = !!liveGame(s);
  return (
    <Link
      href={`/submissions/${s._id}`}
      className="group grid grid-cols-[auto_1fr_auto] md:grid-cols-[1fr_60px_80px_130px_44px] lg:grid-cols-[1fr_140px_150px_80px_170px_44px] gap-x-4 gap-y-2 items-center px-4 py-4 transition-colors hover:bg-[var(--dev-row-hover)]"
      style={{ borderBottom: "1px solid var(--p-card-border)" }}
    >
      <div className="contents md:flex md:items-center md:gap-4 md:min-w-0">
        <div className="w-20 sm:w-24 aspect-video rounded-xl overflow-hidden relative shrink-0" style={{ background: "var(--p-subtle-2)" }}>
          {s.thumbnail ? (
            <Image src={s.thumbnail} alt="" fill unoptimized className="object-cover" />
          ) : (
            <span className="absolute inset-0 flex items-center justify-center" style={{ color: "var(--p-faint)" }}>
              <Icon icon="lucide:gamepad-2" width={22} />
            </span>
          )}
        </div>
        <div className="min-w-0">
          <p className="font-bold text-[15px] truncate">{s.title}</p>
          <p className="dev-mono text-[12px] mt-0.5" style={{ color: "var(--p-text-4)" }}>Updated {timeAgo(s.updatedAt)}</p>
          {live && (
            <p className="md:hidden dev-mono text-[12px] mt-0.5" style={{ color: "var(--p-text-3)" }}>
              {plays(s).toLocaleString()} plays{summary && ` · ${formatMoney(summary.earnedCents)}`}
            </p>
          )}
        </div>
      </div>

      <div className="hidden lg:flex gap-1.5">
        <CheckPill label="Build" status={s.build?.checkStatus} />
        <CheckPill label="Test" status={s.qa?.status} />
      </div>

      <div className="hidden md:flex items-center justify-end gap-3 font-bold tabular-nums">
        {live ? plays(s).toLocaleString() : <span style={{ color: "var(--p-text-4)" }}>—</span>}
        {summary && <span className="hidden lg:block" title="Plays per day, last 30 days"><Sparkline values={summary.plays} /></span>}
      </div>

      <p className="hidden md:block text-right font-bold tabular-nums">
        {summary ? formatMoney(summary.earnedCents) : <span style={{ color: "var(--p-text-4)" }}>—</span>}
      </p>

      <span className="dev-mono justify-self-end md:justify-self-start inline-flex items-center gap-1.5 text-[12px] px-2.5 py-1 rounded-md whitespace-nowrap"
        style={{ color: meta.color, border: `1px solid color-mix(in srgb, ${meta.color} 45%, transparent)` }}>
        <span className="w-1.5 h-1.5 rounded-full" style={{ background: meta.color }} />
        {meta.label}
      </span>

      <span className="hidden md:flex w-10 h-10 rounded-full items-center justify-center transition-colors group-hover:bg-white/10" style={{ background: "var(--p-subtle-2)" }}>
        <Icon icon="lucide:chevron-right" width={18} />
      </span>
    </Link>
  );
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <section className="rounded-3xl p-6 sm:p-10" style={{ background: "var(--p-card)", border: "1px solid var(--p-card-border)" }}>
      <div className="max-w-xl">
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Publish your first game</h2>
        <p className="dev-mono text-[13px] mt-2 leading-relaxed" style={{ color: "var(--p-text-3)" }}>
          Six steps from ZIP to live. Most games are reviewed within a few days.
        </p>
      </div>
      <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-8">
        {STEPS.map((s, i) => (
          <li key={s.title} className="rounded-2xl p-5" style={{ background: "var(--p-subtle)", border: "1px solid var(--p-card-border)" }}>
            <div className="flex items-center justify-between">
              <span className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "rgba(255,152,0,0.12)", color: "var(--dev-accent)" }}>
                <Icon icon={s.icon} width={20} />
              </span>
              <span className="dev-mono text-[11px]" style={{ color: "var(--p-faint)" }}>0{i + 1}</span>
            </div>
            <p className="font-bold mt-4">{s.title}</p>
            <p className="text-[13px] mt-1 leading-relaxed" style={{ color: "var(--p-text-3)" }}>{s.body}</p>
          </li>
        ))}
      </ol>
      <button onClick={onAdd}
        className="mt-8 inline-flex items-center gap-2 h-12 px-6 rounded-full font-bold cursor-pointer"
        style={{ background: "var(--dev-accent)", color: "#1a0a00" }}>
        <Icon icon="lucide:plus" width={18} /> Add your first game
      </button>
    </section>
  );
}

function AddGameDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose();
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [busy, onClose]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { setError("Give your game a name."); inputRef.current?.focus(); return; }
    setBusy(true);
    setError("");
    try {
      const sub = await api.createSubmission({ title: title.trim() });
      router.push(`/submissions/${sub._id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the game");
      setBusy(false);
    }
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
    >
      <div className="absolute inset-0 bg-black/70" onClick={() => !busy && onClose()} />
      <motion.form
        onSubmit={create}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-game-title"
        className="relative w-full max-w-lg rounded-3xl p-6 sm:p-8"
        style={{ background: "var(--p-modal)", border: "1px solid var(--p-card-border)" }}
        initial={reduce ? false : { opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={reduce ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
        transition={{ type: "spring", stiffness: 420, damping: 34 }}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="add-game-title" className="text-2xl font-extrabold tracking-tight">New game</h2>
            <p className="dev-mono text-[12px] mt-1" style={{ color: "var(--p-text-3)" }}>
              Start with a name. You add details, the build and tests next.
            </p>
          </div>
          <button type="button" onClick={onClose} disabled={busy} aria-label="Close"
            className="w-10 h-10 -mr-2 -mt-1 rounded-full flex items-center justify-center cursor-pointer hover:bg-white/10">
            <Icon icon="lucide:x" width={20} />
          </button>
        </div>

        <label htmlFor="new-title" className="block text-sm font-semibold mt-6 mb-2">Title</label>
        <input
          id="new-title"
          ref={inputRef}
          value={title}
          onChange={(e) => { setTitle(e.target.value); setError(""); }}
          placeholder="e.g. Numbers & Counting"
          maxLength={80}
          className="w-full h-13 px-5 rounded-2xl text-[15px] outline-none"
          style={{ background: "var(--p-field)", border: `1px solid ${error ? "var(--p-red)" : "var(--p-input-border)"}`, color: "var(--p-input-text)" }}
        />
        <div className="flex justify-between mt-1.5 dev-mono text-[11px]">
          <span style={{ color: "var(--p-red)" }}>{error}</span>
          <span style={{ color: "var(--p-faint)" }}>{title.length}/80</span>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 mt-6">
          <button type="button" onClick={onClose} disabled={busy}
            className="h-12 px-6 rounded-full font-bold cursor-pointer hover:bg-white/5" style={{ color: "var(--p-text-2)" }}>
            Cancel
          </button>
          <button type="submit" disabled={busy}
            className="h-12 px-7 rounded-full font-bold cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-2"
            style={{ background: "var(--dev-accent)", color: "#1a0a00" }}>
            {busy ? "Creating…" : <>Create game <Icon icon="lucide:arrow-right" width={18} /></>}
          </button>
        </div>
      </motion.form>
    </motion.div>
  );
}
