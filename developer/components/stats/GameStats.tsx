"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@mazaa/shared/lib/api";
import { formatMoney } from "@mazaa/shared/data/earnings";
import type { GameStats as Stats } from "@mazaa/shared/types";
import { formatDay, formatDuration } from "./format";

const RANGES = [7, 30, 90];
const CARD = { background: "var(--p-card)", border: "1px solid var(--p-card-border)" };

const average = (t: { plays: number; seconds: number }) => (t.plays ? t.seconds / t.plays : 0);
const count = (n: number) => n.toLocaleString("en-US");

/** Plays, average time played and earnings of a live game. */
export default function GameStats({ submissionId }: { submissionId: string }) {
  const [range, setRange] = useState(30);
  const [loaded, setLoaded] = useState<{ range: number; stats: Stats } | null>(null);
  const [failed, setFailed] = useState<{ range: number; message: string } | null>(null);

  useEffect(() => {
    let stale = false;
    api.getGameStats(submissionId, range)
      .then((stats) => { if (!stale) { setLoaded({ range, stats }); setFailed(null); } })
      .catch((e: Error) => { if (!stale) setFailed({ range, message: e.message }); });
    return () => { stale = true; };
  }, [submissionId, range]);

  const s = loaded?.stats;
  const error = failed?.range === range ? failed.message : "";

  return (
    <section aria-labelledby="stats-title">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h2 id="stats-title" className="text-2xl font-extrabold tracking-tight">Statistics</h2>
        <div role="group" aria-label="Period" className="dev-mono flex gap-1 p-1 rounded-full text-[12px]" style={CARD}>
          {RANGES.map((r) => (
            <button key={r} onClick={() => setRange(r)} aria-pressed={r === range}
              className="h-8 px-3.5 rounded-full cursor-pointer transition-colors"
              style={r === range ? { background: "var(--p-text)", color: "#160042", fontWeight: 700 } : { color: "var(--p-text-3)" }}>
              {r} days
            </button>
          ))}
        </div>
      </div>

      {error && <p role="alert" className="mt-4 text-sm" style={{ color: "var(--p-red)" }}>Could not load the statistics: {error}</p>}

      {!s ? (
        !error && <div className="mt-5 h-32 rounded-2xl animate-pulse" style={CARD} />
      ) : (
        <div className="transition-opacity" style={{ opacity: loaded.range === range ? 1 : 0.5 }}>
          <div className="mt-5 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <Card title="Plays" value={count(s.total.plays)}>
              {compared(s.total.plays, s.previous?.plays, loaded.range)}
            </Card>
            <Card title="Average time played" value={formatDuration(average(s.total))}>
              {compared(average(s.total), s.previous ? average(s.previous) : undefined, loaded.range)}
            </Card>
            <Card title="Earned in total" value={formatMoney(s.earnedCents)}>
              {s.pendingCents > 0 ? `About ${formatMoney(s.pendingCents)} more, not confirmed yet` : "Confirmed once a month"}
              {" · "}<Link href="/earnings" className="underline whitespace-nowrap" style={{ color: "var(--dev-accent)" }}>See all</Link>
            </Card>
          </div>
          <Table stats={s} />
        </div>
      )}
    </section>
  );
}

function compared(now: number, before: number | undefined, days: number) {
  if (!before) return `Last ${days} days`;
  const change = Math.round(((now - before) / before) * 100);
  if (change === 0) return `Same as the ${days} days before`;
  return `${change > 0 ? "▲" : "▼"} ${Math.abs(change)}% ${change > 0 ? "more" : "less"} than the ${days} days before`;
}

function Card({ title, value, children }: { title: string; value: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 rounded-2xl p-5" style={CARD}>
      <h3 className="text-sm" style={{ color: "var(--p-text-2)" }}>{title}</h3>
      <p className="mt-1 text-3xl font-extrabold tracking-tight">{value}</p>
      <p className="mt-1 text-xs leading-relaxed" style={{ color: "var(--p-text-3)" }}>{children}</p>
    </div>
  );
}

/** Day by day */
function Table({ stats }: { stats: Stats }) {
  const money = stats.days.some((d) => d.estimatedCents !== null);
  const known = stats.days.filter((d) => d.plays !== null).reverse();
  return (
    <div className="mt-3 text-xs" style={{ color: "var(--p-text-3)" }}>
      <p>
        {stats.since ? `Recorded since ${formatDay(stats.since)} ${stats.since.slice(0, 4)}. Days are in UTC.` : "Nothing recorded yet. The numbers start with the next play."}
      </p>
      {known.length > 0 && (
        <details className="mt-1">
          <summary className="w-fit py-1 cursor-pointer underline" style={{ color: "var(--dev-accent)" }}>Show day by day</summary>
          <div className="mt-2 max-h-72 overflow-y-auto rounded-xl px-4" style={CARD}>
            <table className="w-full text-left tabular-nums" style={{ color: "var(--p-text-2)" }}>
              <thead><tr><th className="py-2">Day</th><th className="py-2 text-right">Plays</th><th className="py-2 text-right">Average time</th>{money && <th className="py-2 text-right">Estimated</th>}</tr></thead>
              <tbody>
                {known.map((d) => (
                  <tr key={d.day} style={{ borderTop: "1px solid var(--p-card-border)" }}>
                    <td className="py-1.5">{formatDay(d.day)}</td>
                    <td className="py-1.5 text-right">{count(d.plays!)}</td>
                    <td className="py-1.5 text-right">{d.plays ? formatDuration(d.seconds! / d.plays) : "—"}</td>
                    {money && <td className="py-1.5 text-right">{d.estimatedCents === null ? "—" : formatMoney(d.estimatedCents)}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </div>
  );
}
