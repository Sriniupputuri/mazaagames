"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Submission } from "@/types";
import { useAuth } from "@/contexts/AuthContext";
import { Btn, CheckSummaryBadge, Spinner, StatusBadge, STATUS_META, formatDate, inputCls, inputStyle } from "@/components/dev/ui";

const STEPS = [
  { n: 1, title: "Add game details", body: "Title, description, controls, category, devices and a thumbnail." },
  { n: 2, title: "Upload the ZIP", body: "index.html at the root, max 300 MB. Automated checks run instantly." },
  { n: 3, title: "Test the game", body: "Play it in our QA tool on desktop and phone sizes. Errors are captured live." },
  { n: 4, title: "Self-check & submit", body: "Confirm the checklist and send it to moderation." },
  { n: 5, title: "Moderation", body: "A moderator reviews it and replies in the chat: approve, or request changes." },
  { n: 6, title: "Live!", body: "Approved games are published on Mazaa Games under your studio name." },
];

export default function DeveloperDashboard() {
  const { user } = useAuth();
  const router = useRouter();
  const [subs, setSubs] = useState<Submission[] | null>(null);
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [creating, setCreating] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api.mySubmissions().then(setSubs).catch((e) => setError(e.message));
  }, []);

  const create = async () => {
    if (!title.trim()) {
      setError("Enter a name for your game first.");
      titleRef.current?.focus();
      return;
    }
    setCreating(true);
    setError("");
    try {
      const sub = await api.createSubmission({ title: title.trim() });
      router.push(`/developer/submissions/${sub._id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create the game");
      setCreating(false);
    }
  };

  const live = subs?.filter((s) => s.game).length ?? 0;
  const pending = subs?.filter((s) => s.status === "submitted" || s.status === "in_review").length ?? 0;
  const needsWork = subs?.filter((s) => s.status === "changes_requested" || s.status === "rejected").length ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold" style={{ color: "var(--p-text)" }}>
            {user?.studioName || user?.username}
          </h1>
          <p className="text-sm" style={{ color: "var(--p-text-3)" }}>Your games on Mazaa Games</p>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          {[
            ["Live", live, "var(--p-green)"],
            ["In moderation", pending, "var(--p-blue)"],
            ["Needs changes", needsWork, "var(--p-amber)"],
          ].map(([label, n, color]) => (
            <div key={label as string} className="rounded-xl px-4 py-2" style={{ background: "var(--p-subtle)" }}>
              <p className="text-lg font-extrabold" style={{ color: color as string }}>{n as number}</p>
              <p className="text-[11px] font-bold" style={{ color: "var(--p-faint)" }}>{label as string}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Add game */}
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          ref={titleRef}
          placeholder="Enter your game's title, e.g. Numbers & Counting"
          value={title}
          onChange={(e) => { setTitle(e.target.value); setError(""); }}
          onKeyDown={(e) => e.key === "Enter" && create()}
          maxLength={80}
          className={inputCls}
          style={inputStyle}
        />
        <Btn onClick={create} disabled={creating} className="sm:w-48 shrink-0">
          {creating ? "Creating…" : "+ Add game"}
        </Btn>
      </div>
      {error && <p className="text-sm" style={{ color: "var(--p-red)" }}>{error}</p>}

      {/* Submissions */}
      {subs === null ? (
        <Spinner />
      ) : subs.length === 0 ? (
        <div className="space-y-4">
          <h2 className="text-lg font-extrabold" style={{ color: "var(--p-text)" }}>How publishing works</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {STEPS.map((s) => (
              <div key={s.n} className="panel-card rounded-2xl p-4" style={{ background: "var(--p-card)", border: "1px solid var(--p-card-border)", boxShadow: "var(--p-card-shadow)" }}>
                <p className="text-xs font-extrabold mb-1" style={{ color: "#ff9800" }}>STEP {s.n}</p>
                <p className="font-bold text-sm mb-1" style={{ color: "var(--p-text)" }}>{s.title}</p>
                <p className="text-xs leading-relaxed" style={{ color: "var(--p-text-3)" }}>{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        // One full-width bar per game
        <div className="space-y-3">
          {subs.map((s) => {
            const game = typeof s.game === "object" ? s.game : null;
            return (
              <Link
                key={s._id}
                href={`/developer/submissions/${s._id}`}
                className="panel-card rounded-2xl p-3 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5 transition-colors hover:bg-white/5"
                style={{ background: "var(--p-card)", border: "1px solid var(--p-card-border)", boxShadow: "var(--p-card-shadow)" }}
              >
                <div className="w-full sm:w-36 aspect-video rounded-xl overflow-hidden relative shrink-0" style={{ background: "var(--p-subtle)" }}>
                  {s.thumbnail ? (
                    <Image src={s.thumbnail} alt={s.title} fill unoptimized className="object-cover" />
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center text-2xl">🎮</span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-lg font-extrabold truncate" style={{ color: "var(--p-text)" }}>{s.title}</p>
                  <p className="text-sm" style={{ color: "var(--p-text-3)" }}>{STATUS_META[s.status].hint}</p>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 sm:w-48 shrink-0">
                  <CheckSummaryBadge status={s.build?.checkStatus} label="Build" />
                  <CheckSummaryBadge status={s.qa?.status} label="Test" />
                  {game && <span className="text-xs font-bold" style={{ color: "var(--p-green)" }}>▶ {game.plays ?? 0} plays</span>}
                </div>

                <p className="text-xs sm:w-44 shrink-0" style={{ color: "var(--p-faint)" }}>Updated {formatDate(s.updatedAt)}</p>

                <div className="shrink-0 sm:w-36 sm:flex sm:justify-end">
                  <StatusBadge status={s.status} />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
