"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@mazaa/shared/lib/api";
import { EarningsOverview, EarningsStatement, MonthEarningRow, MonthEstimate } from "@mazaa/shared/types";
import { formatMoney, formatMonth } from "@mazaa/shared/data/earnings";
import ConfirmDialog from "@mazaa/shared/components/ConfirmDialog";
import { Btn, Card, Field, Spinner, inputCls, inputStyle } from "@mazaa/shared/components/dev/ui";

/*
 * Developer earnings. Once a month: enter what each game's page earned (from the ad network's
 * report), then pay the developers whose balance reached the minimum and record it here.
 */

const pad = (n: number) => String(n).padStart(2, "0");
const monthOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
const today = () => `${monthOf(new Date())}-${pad(new Date().getDate())}`;
const lastMonth = () => { const d = new Date(); return monthOf(new Date(d.getFullYear(), d.getMonth() - 1, 1)); };

/** "1,234.5" → 123450. Empty → null, anything else that isn't an amount → undefined. */
function toCents(text: string): number | null | undefined {
  const t = text.trim().replace(/^\$/, "").replace(/,/g, "");
  if (!t) return null;
  const m = /^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(t);
  return m ? Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0")) : undefined;
}
const toText = (cents: number | null) => (cents === null ? "" : (cents / 100).toFixed(2));
const messageOf = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");

export default function AdminEarningsPage() {
  const [overview, setOverview] = useState<EarningsOverview | null>(null);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [version, setVersion] = useState(0); // goes up after every change, to reload balances

  useEffect(() => {
    api.getEarningsOverview().then((o) => { setOverview(o); setError(""); }).catch((e) => setError(messageOf(e)));
  }, [version]);
  const changed = useCallback(() => setVersion((v) => v + 1), []);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Developer earnings</h1>
        {overview && (
          <p className="text-sm" style={{ color: "var(--p-text-3)" }}>
            Developers get {overview.sharePercent}% of the net ad revenue. Payouts start at {formatMoney(overview.minPayoutCents)}.
          </p>
        )}
      </div>
      {error && <p role="alert" className="text-sm" style={{ color: "var(--p-red)" }}>{error}</p>}

      <MonthCard onChange={changed} />

      <Card title="Balances">
        {!overview ? (!error && <Spinner />) : overview.developers.length === 0 ? (
          <p className="text-sm" style={{ color: "var(--p-text-3)" }}>No developer has a published game yet.</p>
        ) : (
          <ul>
            {overview.developers.map((d) => {
              const due = d.balanceCents >= overview.minPayoutCents;
              const open = openId === d._id;
              return (
                <li key={d._id} className="py-3" style={{ borderTop: "1px solid var(--p-card-border)" }}>
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                    <div className="min-w-0 flex-1 basis-48">
                      <p className="font-bold truncate" style={{ color: "var(--p-text)" }}>{d.name}</p>
                      <p className="text-xs truncate" style={{ color: "var(--p-text-3)" }}>{d.email}{d.invitedBy && ` · invited by ${d.invitedBy}`}</p>
                    </div>
                    <div className="sm:text-right">
                      <p className="font-extrabold tabular-nums" style={{ color: due ? "var(--p-green)" : "var(--p-text)" }}>{formatMoney(d.balanceCents)}</p>
                      <p className="text-xs" style={{ color: "var(--p-text-3)" }}>{due ? "Ready to pay" : `Earned ${formatMoney(d.earnedCents)}, paid ${formatMoney(d.paidCents)}`}</p>
                    </div>
                    <Btn variant={due ? "primary" : "ghost"} onClick={() => setOpenId(open ? null : d._id)}>{open ? "Close" : "Payouts"}</Btn>
                  </div>
                  {open && <Payouts key={version} developer={d._id} name={d.name} invitedBy={d.invitedBy} onChange={changed} />}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}

function MonthCard({ onChange }: { onChange: () => void }) {
  const [month, setMonth] = useState(lastMonth);
  const [loaded, setLoaded] = useState<{ month: string; rows: MonthEarningRow[]; estimate: MonthEstimate } | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0); // goes up when AdSense was read again

  useEffect(() => {
    if (!month) return;
    let stale = false;
    Promise.all([api.getMonthEarnings(month), api.getMonthEstimate(month)])
      .then(([rows, estimate]) => { if (!stale) { setLoaded({ month, rows, estimate }); setError(""); } })
      .catch((e) => { if (!stale) setError(messageOf(e)); });
    return () => { stale = true; };
  }, [month, version]);

  return (
    <Card
      title="Revenue per game"
      right={
        <input type="month" aria-label="Month" value={month} max={monthOf(new Date())} onChange={(e) => setMonth(e.target.value)}
          className={`${inputCls} !w-auto [color-scheme:dark]`} style={inputStyle} />
      }
    >
      <p className="text-sm mb-3" style={{ color: "var(--p-text-3)" }}>
        Enter the net ad revenue of each game&apos;s page in US dollars, before the split. Leave it empty to remove an amount.
      </p>
      {loaded?.month === month && <AdSense month={month} estimate={loaded.estimate} onRead={() => setVersion((v) => v + 1)} />}
      {error && <p role="alert" className="text-sm" style={{ color: "var(--p-red)" }}>{error}</p>}
      {!month ? null : loaded?.month !== month ? (!error && <Spinner />) : loaded.rows.length === 0 ? (
        <p className="text-sm" style={{ color: "var(--p-text-3)" }}>
          No published game belongs to a developer account yet. Games you upload yourself don&apos;t appear here.
        </p>
      ) : (
        <ul>
          {loaded.rows.map((r) => (
            <GameRow key={`${month}-${r.game}-${version}`} month={month} row={r} estimate={loaded.estimate.days ? loaded.estimate.games[r.game] : undefined} onSaved={onChange} />
          ))}
        </ul>
      )}
    </Card>
  );
}

/** Where the suggested amounts come from, or how to get them */
function AdSense({ month, estimate: e, onRead }: { month: string; estimate: MonthEstimate; onRead: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(e.error);

  const read = async () => {
    setBusy(true);
    setError("");
    try { await api.syncAdIncome(); onRead(); } catch (err) { setError(messageOf(err)); }
    setBusy(false);
  };

  return (
    <div className="mb-3 rounded-xl px-4 py-3 text-sm flex flex-wrap items-center gap-x-4 gap-y-2" style={{ background: "var(--p-subtle)", color: "var(--p-text-2)" }}>
      <div className="min-w-0 flex-1 basis-64">
        {!e.connected ? (
          <p>AdSense is not connected, so amounts are typed in by hand. To connect it, run <code>npm run connect-adsense</code> in the backend folder.</p>
        ) : e.days === 0 ? (
          <p>Nothing read from AdSense for {formatMonth(month)} yet.</p>
        ) : (
          <p>
            AdSense: the ads on all game pages earned <b>{formatMoney(e.totalCents)}</b> in {formatMonth(month)}, split by ads seen.
            {e.unsplitCents > 0 && <> <b>{formatMoney(e.unsplitCents)}</b> of it is from days without counted ads, so no game got it.</>}
            {" "}{month < monthOf(new Date()) ? "Check the suggested amounts and save each one." : "The month isn't over, so nothing is filled in yet."}
          </p>
        )}
        {error && <p role="alert" className="mt-1" style={{ color: "var(--p-red)" }}>{error}</p>}
      </div>
      {e.connected && <Btn variant="ghost" onClick={read} disabled={busy}>{busy ? "Reading…" : "Read AdSense now"}</Btn>}
    </div>
  );
}

function GameRow({ month, row, estimate, onSaved }: {
  month: string; row: MonthEarningRow; estimate?: MonthEstimate["games"][string]; onSaved: () => void;
}) {
  const [saved, setSaved] = useState(row.netCents);
  // A finished month starts with the estimate filled in; it only counts once it is saved
  const suggested = estimate && month < monthOf(new Date()) ? estimate.netCents : null;
  const [bonus, setBonus] = useState(row.referralCents);
  const [text, setText] = useState(toText(row.netCents ?? suggested));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const cents = toCents(text);
  const dirty = cents !== saved;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dirty || busy) return;
    if (cents === undefined) { setError("Enter an amount like 12.50"); return; }
    setBusy(true);
    setError("");
    try {
      setBonus((await api.setGameEarning(month, row.game, cents)).referralCents);
      setSaved(cents);
      setText(toText(cents));
      onSaved();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="py-3" style={{ borderTop: "1px solid var(--p-card-border)" }}>
      <form onSubmit={save} className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1 basis-48">
          <p className="font-bold truncate" style={{ color: "var(--p-text)" }}>{row.title}</p>
          <p className="text-xs truncate" style={{ color: "var(--p-text-3)" }}>
            {row.publisher}{estimate && ` · ${estimate.ads.toLocaleString("en-US")} ads seen, estimate ${formatMoney(estimate.netCents)}`}
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm" style={{ color: "var(--p-text-3)" }}>
          $
          <input inputMode="decimal" placeholder="0.00" aria-label={`Net revenue of ${row.title}, ${formatMonth(month)}`} value={text}
            onChange={(e) => { setText(e.target.value); setError(""); }}
            className={`${inputCls} !w-32 text-right tabular-nums`} style={inputStyle} />
        </label>
        <p className="w-36 text-sm tabular-nums" style={{ color: "var(--p-text-2)" }}>
          {typeof cents === "number" ? `Developer: ${formatMoney(Math.round((cents * row.sharePercent) / 100))}` : ""}
          {bonus > 0 && !dirty && <span className="block text-xs">Inviter: {formatMoney(bonus)}</span>}
        </p>
        <Btn type="submit" variant={dirty ? "primary" : "ghost"} disabled={!dirty || busy} className="w-24">
          {busy ? "Saving…" : dirty || saved === null ? "Save" : "Saved"}
        </Btn>
      </form>
      {error && <p role="alert" className="text-sm mt-1.5" style={{ color: "var(--p-red)" }}>{error}</p>}
    </li>
  );
}

function Payouts({ developer, name, invitedBy, onChange }: { developer: string; name: string; invitedBy: string | null; onChange: () => void }) {
  const [data, setData] = useState<EarningsStatement | null>(null);
  const [amount, setAmount] = useState("");
  const [paidAt, setPaidAt] = useState(today);
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState<EarningsStatement["payouts"][number] | null>(null);

  useEffect(() => {
    api.getDeveloperStatement(developer)
      .then((s) => { setData(s); setAmount(toText(s.balanceCents)); })
      .catch((e) => setError(messageOf(e)));
  }, [developer]);

  const [uninviting, setUninviting] = useState(false);

  const run = async (job: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await job();
      onChange();
    } catch (e) {
      setError(messageOf(e));
      setBusy(false);
      setRemoving(null);
      setUninviting(false);
    }
  };

  const record = (e: React.FormEvent) => {
    e.preventDefault();
    const amountCents = toCents(amount);
    if (!amountCents) { setError("Enter the amount that was paid, like 120.00"); return; }
    run(() => api.recordPayout({ developer, amountCents, paidAt, reference }));
  };

  return (
    <div className="mt-3 rounded-xl p-4 space-y-4" style={{ background: "var(--p-subtle)" }}>
      {!data && !error && <Spinner />}
      {data && (data.balanceCents >= data.minPayoutCents ? (
        <form onSubmit={record} className="flex flex-wrap items-end gap-3">
          <div className="w-32">
            <Field label="Amount paid ($)">
              <input aria-label="Amount paid" inputMode="decimal" value={amount} onChange={(e) => { setAmount(e.target.value); setError(""); }} className={inputCls} style={inputStyle} />
            </Field>
          </div>
          <div className="w-44">
            <Field label="Date paid">
              <input aria-label="Date paid" type="date" required max={today()} value={paidAt} onChange={(e) => setPaidAt(e.target.value)} className={`${inputCls} [color-scheme:dark]`} style={inputStyle} />
            </Field>
          </div>
          <div className="flex-1 min-w-48">
            <Field label="Reference (the developer sees this)">
              <input aria-label="Reference" maxLength={120} placeholder="Bank transfer number" value={reference} onChange={(e) => setReference(e.target.value)} className={inputCls} style={inputStyle} />
            </Field>
          </div>
          <Btn type="submit" disabled={busy}>{busy ? "Saving…" : "Record payout"}</Btn>
          <p className="basis-full text-xs" style={{ color: "var(--p-text-3)" }}>
            This only keeps the record. Send the money first, from your bank or payment service.
          </p>
        </form>
      ) : (
        <p className="text-sm" style={{ color: "var(--p-text-2)" }}>
          The balance is below the {formatMoney(data.minPayoutCents)} minimum. It carries over to the next month.
        </p>
      ))}
      {error && <p role="alert" className="text-sm" style={{ color: "var(--p-red)" }}>{error}</p>}
      {data && data.payouts.length > 0 && (
        <ul className="text-sm">
          {data.payouts.map((p) => (
            <li key={p._id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2" style={{ borderTop: "1px solid var(--p-card-border)", color: "var(--p-text-2)" }}>
              <span>{new Date(p.paidAt).toLocaleDateString("en-US", { dateStyle: "medium", timeZone: "UTC" })}</span>
              <span className="font-bold tabular-nums">{formatMoney(p.amountCents)}</span>
              <span className="flex-1 min-w-0 truncate" style={{ color: "var(--p-text-3)" }}>{p.reference}</span>
              <button type="button" onClick={() => setRemoving(p)} className="font-bold cursor-pointer" style={{ color: "var(--p-red)" }}>Remove</button>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        isOpen={!!removing}
        title="Remove this payout?"
        message={removing ? `${formatMoney(removing.amountCents)} goes back to ${name}'s balance. Only do this if the payout was recorded by mistake.` : ""}
        confirmLabel="Remove"
        loading={busy}
        onConfirm={() => removing && run(() => api.deletePayout(removing._id))}
        onCancel={() => setRemoving(null)}
      />
      {invitedBy && (
        <p className="text-sm" style={{ color: "var(--p-text-2)" }}>
          Invited by {invitedBy}, who gets a bonus from {name}&apos;s games.{" "}
          <button type="button" onClick={() => setUninviting(true)} className="font-bold cursor-pointer" style={{ color: "var(--p-red)" }}>Remove invitation</button>
        </p>
      )}
      <ConfirmDialog
        isOpen={uninviting}
        title="Remove this invitation?"
        message={`${invitedBy} gets no more bonuses from ${name}'s games. Months already saved stay as they are. This can't be undone.`}
        confirmLabel="Remove"
        loading={busy}
        onConfirm={() => run(() => api.removeReferral(developer))}
        onCancel={() => setUninviting(false)}
      />
    </div>
  );
}
