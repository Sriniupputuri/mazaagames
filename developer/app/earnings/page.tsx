"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Icon } from "@iconify/react";
import { api } from "@mazaa/shared/lib/api";
import { EarningsStatement } from "@mazaa/shared/types";
import { formatMoney, formatMonth } from "@mazaa/shared/data/earnings";
import { Spinner } from "@mazaa/shared/components/dev/ui";

const CARD = { background: "var(--p-card)", border: "1px solid var(--p-card-border)" };

export default function EarningsPage() {
  const [data, setData] = useState<EarningsStatement | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.myEarnings().then(setData).catch((e) => setError(e.message));
  }, []);

  const months = useMemo(() => {
    const byMonth = new Map<string, EarningsStatement["earnings"]>();
    data?.earnings.forEach((e) => byMonth.set(e.month, [...(byMonth.get(e.month) ?? []), e]));
    // Months with only a referral bonus are listed too
    data?.bonuses.forEach((b) => { if (!byMonth.has(b.month)) byMonth.set(b.month, []); });
    return [...byMonth].sort(([a], [b]) => b.localeCompare(a));
  }, [data]);

  if (error) return <p style={{ color: "var(--p-red)" }}>Couldn&apos;t load your earnings: {error}</p>;
  if (!data) return <Spinner />;

  const bonusOf = (month: string) => data.bonuses.find((b) => b.month === month)?.amountCents ?? 0;
  const min = formatMoney(data.minPayoutCents);
  const left = data.minPayoutCents - data.balanceCents;
  const progress = Math.max(0, Math.min(100, (data.balanceCents / data.minPayoutCents) * 100));

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">Earnings</h1>
        <p className="mt-3 max-w-2xl leading-relaxed" style={{ color: "var(--p-text-2)" }}>
          You get {data.sharePercent}% of the net revenue from ads on your games&apos; pages. Amounts are added once a month.{" "}
          <Link href="/guidelines#earnings" className="underline" style={{ color: "var(--dev-accent)" }}>How earnings work</Link>
        </p>
      </div>

      <section aria-label="Balance" className="rounded-3xl p-6 sm:p-8 grid md:grid-cols-[1.4fr_1fr_1fr] gap-6 md:gap-8 md:items-end" style={CARD}>
        <div>
          <p className="text-sm font-semibold" style={{ color: "var(--p-text-3)" }}>Balance</p>
          <p className="mt-1 text-5xl font-extrabold tracking-tight tabular-nums">{formatMoney(data.balanceCents)}</p>
          <div className="mt-4 h-2 rounded-full overflow-hidden" style={{ background: "var(--p-subtle-2)" }}>
            <div className="h-full rounded-full" style={{ width: `${progress}%`, background: "var(--dev-accent)" }} />
          </div>
          <p className="mt-2 text-sm" style={{ color: "var(--p-text-2)" }}>
            {left > 0 ? `${formatMoney(left)} more until your next payout (minimum ${min}).` : "Ready for the next monthly payout."}
          </p>
        </div>
        <Total label="Earned in total" cents={data.earnedCents} />
        <Total label="Paid out" cents={data.paidCents} />
      </section>

      <section>
        <h2 className="text-2xl font-extrabold tracking-tight">Monthly earnings</h2>
        {months.length === 0 ? (
          <div className="mt-4 rounded-2xl p-6 sm:p-8" style={CARD}>
            <p className="font-bold">No earnings yet</p>
            <p className="mt-1 text-sm leading-relaxed" style={{ color: "var(--p-text-3)" }}>
              When one of your live games earns ad revenue, the amount appears here after the month ends.
            </p>
            <Link href="/" className="mt-4 inline-flex items-center gap-2 text-sm font-bold" style={{ color: "var(--dev-accent)" }}>
              Go to My Games <Icon icon="lucide:arrow-right" width={16} />
            </Link>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {months.map(([month, rows]) => (
              <div key={month} className="rounded-2xl overflow-hidden" style={CARD}>
                <div className="flex justify-between gap-4 px-4 sm:px-5 py-3.5 font-bold" style={{ background: "var(--p-subtle)" }}>
                  <h3>{formatMonth(month)}</h3>
                  <p className="tabular-nums">{formatMoney(rows.reduce((n, r) => n + r.amountCents, bonusOf(month)))}</p>
                </div>
                <ul className="divide-y divide-white/[0.07]">
                  {rows.map((r) => (
                    <li key={r._id} className="flex justify-between gap-4 px-4 sm:px-5 py-3 text-[15px]">
                      <div className="min-w-0">
                        <p className="truncate">{r.gameTitle}</p>
                        <p className="text-sm" style={{ color: "var(--p-text-3)" }}>{r.sharePercent}% of {formatMoney(r.netCents)}</p>
                      </div>
                      <p className="shrink-0 tabular-nums">{formatMoney(r.amountCents)}</p>
                    </li>
                  ))}
                  {bonusOf(month) > 0 && (
                    <li className="flex justify-between gap-4 px-4 sm:px-5 py-3 text-[15px]">
                      <Link href="/refer" className="underline" style={{ color: "var(--dev-accent)" }}>Refer &amp; Earn bonus</Link>
                      <p className="shrink-0 tabular-nums">{formatMoney(bonusOf(month))}</p>
                    </li>
                  )}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      {data.payouts.length > 0 && (
        <section>
          <h2 className="text-2xl font-extrabold tracking-tight">Payouts</h2>
          <ul className="mt-4 rounded-2xl divide-y divide-white/[0.07]" style={CARD}>
            {data.payouts.map((p) => (
              <li key={p._id} className="flex justify-between gap-4 px-4 sm:px-5 py-3.5 text-[15px]">
                <div className="min-w-0">
                  <p>{new Date(p.paidAt).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" })}</p>
                  {p.reference && <p className="text-sm break-words" style={{ color: "var(--p-text-3)" }}>Reference: {p.reference}</p>}
                </div>
                <p className="shrink-0 font-bold tabular-nums">{formatMoney(p.amountCents)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Total({ label, cents }: { label: string; cents: number }) {
  return (
    <div>
      <p className="text-sm font-semibold" style={{ color: "var(--p-text-3)" }}>{label}</p>
      <p className="mt-1 text-2xl font-extrabold tabular-nums">{formatMoney(cents)}</p>
    </div>
  );
}
