"use client";

import { useCallback, useEffect, useState } from "react";
import { siteUrl } from "@mazaa/shared/lib/urls";
import Image from "next/image";
import { api } from "@mazaa/shared/lib/api";
import { GameIssue } from "@mazaa/shared/types";
import AdminPagination from "@/components/AdminPagination";
import { Btn, Spinner, formatDate } from "@mazaa/shared/components/dev/ui";

/*
 * Problems with live games. "Automatic" rows come from the error reporter in the
 * public player (hosted games only); "Player" rows come from the Report button.
 * Identical problems are grouped, so the count shows how often it happened.
 */

const STATUS_TABS = [
  { id: "open", label: "Open" },
  { id: "resolved", label: "Resolved" },
] as const;

const SOURCE_TABS = [
  { id: "", label: "All sources" },
  { id: "auto", label: "Automatic" },
  { id: "player", label: "Player reports" },
] as const;

const KIND_LABELS: Record<string, string> = {
  "load-failed": "Failed to load",
  "js-error": "JavaScript error",
  "resource-error": "File failed to load",
};

const tabStyle = (active: boolean) =>
  active
    ? { background: "linear-gradient(135deg,#ff9800,#ff2975)", color: "#fff" }
    : { background: "var(--p-subtle)", color: "var(--p-text-3)" };

export default function AdminIssuesPage() {
  const [status, setStatus] = useState<"open" | "resolved">("open");
  const [source, setSource] = useState("");
  const [data, setData] = useState<GameIssue[] | null>(null);
  const [open, setOpen] = useState(0);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [limit, setLimit] = useState(20);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback((p: number) => {
    setData(null);
    setError("");
    api.getAdminIssues({ status, source: source || undefined, page: p, limit })
      .then((res) => {
        setData(res.data);
        setOpen(res.open);
        setTotal(res.total);
        setTotalPages(res.totalPages);
        setPage(res.page);
      })
      .catch((e) => setError(e.message));
  }, [status, source, limit]);

  useEffect(() => {
    const id = setTimeout(() => load(1), 0);
    return () => clearTimeout(id);
  }, [load]);

  const toggleResolved = async (issue: GameIssue) => {
    setBusyId(issue._id);
    try {
      await api.setIssueResolved(issue._id, !issue.resolved);
      load(page);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update the issue");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold" style={{ color: "var(--p-text)" }}>Game issues</h1>
        <p className="text-sm" style={{ color: "var(--p-text-3)" }}>
          Problems players hit with live games: automatic error reports from the game player, and reports sent with the Report button.
        </p>
      </div>

      <div className="flex gap-2 flex-wrap">
        {STATUS_TABS.map((t) => (
          <button key={t.id} onClick={() => setStatus(t.id)} className="px-3 py-1.5 rounded-lg text-sm font-bold cursor-pointer" style={tabStyle(status === t.id)}>
            {t.label}{t.id === "open" && <span className="opacity-70"> ({open})</span>}
          </button>
        ))}
        <span className="w-px mx-1" style={{ background: "var(--p-card-border)" }} />
        {SOURCE_TABS.map((t) => (
          <button key={t.id} onClick={() => setSource(t.id)} className="px-3 py-1.5 rounded-lg text-sm font-bold cursor-pointer" style={tabStyle(source === t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {error && <p className="text-sm" style={{ color: "var(--p-red)" }}>{error}</p>}

      {data === null ? (
        !error && <Spinner />
      ) : data.length === 0 ? (
        <p className="text-sm py-10 text-center" style={{ color: "var(--p-text-4)" }}>
          {status === "open" ? "No open issues. Every game is behaving. 🎉" : "No resolved issues yet."}
        </p>
      ) : (
        <div className="panel-card rounded-2xl overflow-hidden" style={{ background: "var(--p-card)", border: "1px solid var(--p-card-border)", boxShadow: "var(--p-card-shadow)" }}>
          {data.map((issue) => {
            const isOpen = expanded === issue._id;
            const label = issue.source === "player" ? issue.kind : KIND_LABELS[issue.kind] ?? issue.kind;
            return (
              <div key={issue._id} style={{ borderBottom: "1px solid var(--p-card-border)" }}>
                <div className="flex items-center gap-4 px-4 py-3">
                  <div className="w-20 aspect-video rounded-lg overflow-hidden relative shrink-0" style={{ background: "var(--p-subtle)" }}>
                    {issue.game?.thumbnail && <Image src={issue.game.thumbnail} alt={issue.game.title} fill unoptimized className="object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold truncate" style={{ color: "var(--p-text)" }}>
                      {issue.game ? (
                        <a href={siteUrl(`/games/${issue.game.slug}`)} target="_blank" rel="noopener noreferrer" className="hover:underline">{issue.game.title}</a>
                      ) : "Deleted game"}
                      <span className="ml-2 text-xs font-bold px-2 py-0.5 rounded-full"
                        style={issue.source === "player"
                          ? { background: "rgba(96,165,250,0.15)", color: "#2563eb" }
                          : { background: "rgba(239,68,68,0.12)", color: "var(--p-red)" }}>
                        {issue.source === "player" ? "Player" : "Automatic"}
                      </span>
                    </p>
                    <p className="text-sm font-semibold truncate" style={{ color: "var(--p-text-2)" }}>{label}</p>
                    {issue.message && <p className="text-xs font-mono truncate" style={{ color: "var(--p-text-3)" }} title={issue.message}>{issue.message}</p>}
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <p className="text-sm font-extrabold" style={{ color: "var(--p-text)" }}>×{issue.count}</p>
                    <p className="text-[11px]" style={{ color: "var(--p-faint)" }}>last {formatDate(issue.lastSeen)}</p>
                  </div>
                  <div className="flex flex-col gap-1.5 shrink-0">
                    <Btn variant={issue.resolved ? "ghost" : "success"} onClick={() => toggleResolved(issue)} disabled={busyId === issue._id}>
                      {issue.resolved ? "Reopen" : "Resolve"}
                    </Btn>
                    {issue.samples.length > 0 && (
                      <button onClick={() => setExpanded(isOpen ? null : issue._id)} className="text-xs font-bold cursor-pointer" style={{ color: "#ff9800" }}>
                        {isOpen ? "Hide details" : `Details (${issue.samples.length})`}
                      </button>
                    )}
                  </div>
                </div>
                {isOpen && (
                  <ul className="px-4 pb-3 space-y-1.5">
                    {[...issue.samples].reverse().map((s, i) => (
                      <li key={i} className="text-xs rounded-lg px-3 py-2 break-words" style={{ background: "var(--p-subtle)", color: "var(--p-text-2)" }}>
                        <span style={{ color: "var(--p-faint)" }}>{formatDate(s.at)} · </span>{s.text}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}

      {data && data.length > 0 && (
        <AdminPagination page={page} totalPages={totalPages} total={total} limit={limit} onPageChange={load} onLimitChange={setLimit} />
      )}
    </div>
  );
}
