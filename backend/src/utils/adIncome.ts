import AdIncome from "../models/AdIncome";
import GameDay from "../models/GameDay";
import { dayKey } from "./plays";

/*
 * Ad income per game. AdSense only says what the ad units on the game pages earned together, so each
 * day's income is split over the games by how many ads were seen on their pages (GameDay.ads).
 * These are estimates: a developer is only credited when an admin confirms the month (GameEarning).
 *
 * Off until backend/.env has the ADSENSE_ settings: `npm run connect-adsense` gets them.
 */

const DAYS = 35; // read again every time, because AdSense still corrects recent days
const EVERY_MS = 6 * 60 * 60 * 1000;

const settings = () => {
  const e = process.env;
  const units = (e.ADSENSE_GAME_UNITS ?? "").split(",").map((u) => u.trim()).filter(Boolean);
  if (!e.ADSENSE_OAUTH_CLIENT_ID || !e.ADSENSE_OAUTH_CLIENT_SECRET || !e.ADSENSE_REFRESH_TOKEN || !e.ADSENSE_ACCOUNT || !units.length) return null;
  return { id: e.ADSENSE_OAUTH_CLIENT_ID, secret: e.ADSENSE_OAUTH_CLIENT_SECRET, refresh: e.ADSENSE_REFRESH_TOKEN, account: e.ADSENSE_ACCOUNT, units };
};
type Settings = NonNullable<ReturnType<typeof settings>>;

let lastSync: Date | null = null;
let lastError = "";
let running: Promise<void> | null = null;

async function googleJson(url: string, init?: RequestInit) {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(30_000) });
  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    if (body.error === "invalid_grant") throw new Error("Google no longer accepts the connection. Run npm run connect-adsense again.");
    const err = body.error as { message?: string } | string | undefined;
    throw new Error(`Google answered ${res.status}: ${(typeof err === "object" ? err?.message : err) ?? "unknown error"}`);
  }
  return body;
}

/** Income of the game pages' ad units per day, in millionths of a dollar */
async function readAdSense(s: Settings, from: string, to: string) {
  const { access_token } = await googleJson("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({ client_id: s.id, client_secret: s.secret, refresh_token: s.refresh, grant_type: "refresh_token" }),
  });
  const q = new URLSearchParams({ dateRange: "CUSTOM", currencyCode: "USD", metrics: "ESTIMATED_EARNINGS" });
  q.append("dimensions", "DATE");
  q.append("dimensions", "AD_UNIT_ID");
  for (const [name, day] of [["startDate", from], ["endDate", to]]) {
    const [y, m, d] = day.split("-").map(Number);
    q.set(`${name}.year`, String(y));
    q.set(`${name}.month`, String(m));
    q.set(`${name}.day`, String(d));
  }
  const report = await googleJson(`https://adsense.googleapis.com/v2/${s.account}/reports:generate?${q}`, {
    headers: { Authorization: `Bearer ${access_token}` },
  });
  const perDay = new Map<string, number>();
  for (const row of (report.rows ?? []) as { cells: { value?: string }[] }[]) {
    const [day, unit, amount] = row.cells.map((c) => c.value ?? "");
    // The unit is written as "ca-pub-123:456"; the settings hold the last part
    if (!s.units.includes(unit.split(":").pop()!)) continue;
    const micros = Math.round(Number(amount) * 1e6);
    if (!Number.isFinite(micros)) throw new Error("AdSense sent an amount that is not a number");
    perDay.set(day, (perDay.get(day) ?? 0) + Math.max(0, micros));
  }
  return perDay;
}

/** Splits one day's income over the games by ads seen. Every millionth is given out exactly once. */
async function splitDay(day: string, micros: number) {
  const rows = await GameDay.find({ day, ads: { $gt: 0 } }).select("ads").sort({ ads: -1, _id: 1 }).lean();
  const ads = rows.reduce((n, r) => n + r.ads, 0);
  let left = micros;
  const parts = rows.map((r) => { const part = Math.floor((micros * r.ads) / ads); left -= part; return part; });
  if (parts.length) parts[0] += left; // what rounding left over
  if (rows.length) {
    await GameDay.bulkWrite(rows.map((r, i) => ({ updateOne: { filter: { _id: r._id }, update: { $set: { adMicros: parts[i] } } } })));
  }
  await AdIncome.updateOne({ day }, { $set: { micros, unsplitMicros: rows.length ? 0 : micros } }, { upsert: true });
}

/** Reads the last weeks from AdSense and splits them again. Only finished days. */
export function syncAdIncome(): Promise<void> {
  running ??= (async () => {
    const s = settings();
    if (!s) throw new Error("AdSense is not connected");
    const days = Array.from({ length: DAYS }, (_, i) => dayKey(Date.now() - (DAYS - i) * 86_400_000));
    const income = await readAdSense(s, days[0], days[days.length - 1]);
    for (const day of days) await splitDay(day, income.get(day) ?? 0);
    lastSync = new Date();
    lastError = "";
  })()
    .catch((e: Error) => { lastError = e.message; throw e; })
    .finally(() => { running = null; });
  return running;
}

export function scheduleAdIncome() {
  if (!settings()) return;
  const run = () => syncAdIncome().catch((e: Error) => console.error("[ad income] failed:", e.message));
  setTimeout(run, 60 * 1000).unref();
  setInterval(run, EVERY_MS).unref();
}

/** For the admin's monthly screen: each game's estimate and ads seen, before the developer's share. */
export async function monthEstimate(month: string) {
  const inMonth = { $gte: `${month}-01`, $lte: `${month}-31` };
  const [games, income] = await Promise.all([
    GameDay.aggregate<{ _id: unknown; ads: number; micros: number }>([
      { $match: { day: inMonth } },
      { $group: { _id: "$game", ads: { $sum: "$ads" }, micros: { $sum: "$adMicros" } } },
    ]),
    AdIncome.find({ day: inMonth }).lean(),
  ]);
  const cents = (micros: number) => Math.round(micros / 1e4);
  return {
    connected: !!settings(),
    lastSync,
    error: lastError,
    days: income.length, // days of the month AdSense was read for
    totalCents: cents(income.reduce((n, d) => n + d.micros, 0)),
    unsplitCents: cents(income.reduce((n, d) => n + d.unsplitMicros, 0)),
    games: Object.fromEntries(games.map((g) => [String(g._id), { ads: g.ads, netCents: cents(g.micros) }])),
  };
}
