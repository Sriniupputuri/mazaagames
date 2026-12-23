import { randomUUID } from "crypto";
import mongoose from "mongoose";
import Game from "../models/Game";
import GameDay from "../models/GameDay";
import AdIncome from "../models/AdIncome";
import GameEarning from "../models/GameEarning";
import { DEVELOPER_SHARE_PERCENT } from "./earnings";

/*
 * Counts plays and time played, and reads them back for the developer portal.
 * Running plays are kept in memory (enough for one API process, as deployed): a restart only
 * loses the rest of the time of the games being played at that moment.
 */

type Id = mongoose.Types.ObjectId;
interface Play { game: string; day: string; seen: number; seconds: number }

const DAY_MS = 86_400_000;
const PLAY_EXPIRES_MS = 60 * 60 * 1000; // no news for this long: the play is over
const MAX_PLAY_SECONDS = 4 * 60 * 60;   // a tab left open must not ruin the average
const running = new Map<string, Play>();

// At most this many new plays per visitor address in 10 minutes. High, because a school or a
// mobile network can share one address.
const MAX_STARTS = 300;
const WINDOW_MS = 10 * 60 * 1000;
const starts = new Map<string, { n: number; reset: number }>();
// Ads seen decide how income is split, so one address can only add this many per game and day
const MAX_ADS = 150;
const adsSeen = new Map<string, number>(); // "day game address"

setInterval(() => {
  const now = Date.now();
  for (const [id, p] of running) if (now - p.seen > PLAY_EXPIRES_MS) running.delete(id);
  for (const [ip, s] of starts) if (s.reset < now) starts.delete(ip);
  const today = dayKey(now);
  for (const key of adsSeen.keys()) if (!key.startsWith(today)) adsSeen.delete(key);
}, 5 * 60 * 1000).unref();

export const dayKey = (ms: number) => new Date(ms).toISOString().slice(0, 10);

async function add(game: string, day: string, inc: { plays?: number; seconds?: number; ads?: number }) {
  const save = () => GameDay.updateOne({ game, day }, { $inc: inc }, { upsert: true });
  // Two first plays of the day at the same moment: one of them finds the row already made
  await save().catch((e) => { if (e?.code === 11000) return save(); throw e; });
}

/** Counts a play. Returns its id for addPlayTime, "limited", or null if there is no such game. */
export async function startPlay(game: string, ip: string): Promise<string | null> {
  const now = Date.now();
  const s = starts.get(ip);
  if (!s || s.reset < now) starts.set(ip, { n: 1, reset: now + WINDOW_MS });
  else if (++s.n > MAX_STARTS) return "limited";

  if (!mongoose.isValidObjectId(game)) return null;
  const found = await Game.updateOne({ _id: game }, { $inc: { plays: 1 } }, { timestamps: false });
  if (!found.matchedCount) return null;
  const day = dayKey(now);
  await add(game, day, { plays: 1 });
  const id = randomUUID();
  running.set(id, { game, day, seen: now, seconds: 0 });
  return id;
}

/** An ad was seen on the game's page. False: there is no such game. */
export async function countAd(game: string, ip: string): Promise<boolean> {
  if (!mongoose.isValidObjectId(game) || !(await Game.exists({ _id: game }))) return false;
  const day = dayKey(Date.now());
  const key = `${day} ${game} ${ip}`;
  const n = (adsSeen.get(key) ?? 0) + 1;
  adsSeen.set(key, n);
  if (n <= MAX_ADS) await add(game, day, { ads: 1 });
  return true;
}

/** Adds time to a running play: never more than has really passed since the last time. */
export async function addPlayTime(id: string, claimed: number): Promise<void> {
  const play = running.get(id);
  if (!play || !Number.isFinite(claimed)) return;
  const now = Date.now();
  const passed = Math.ceil((now - play.seen) / 1000);
  const seconds = Math.min(Math.round(claimed), passed, MAX_PLAY_SECONDS - play.seconds);
  if (seconds <= 0) return;
  play.seen = now;
  play.seconds += seconds;
  await add(play.game, play.day, { seconds });
}

/** The last `count` days, oldest first, ending `skip` days ago. */
const lastDays = (count: number, skip = 0) =>
  Array.from({ length: count }, (_, i) => dayKey(Date.now() - (count - 1 - i + skip) * DAY_MS));

/** The first day anything was recorded. Days before it are unknown, not zero. */
const recordedSince = async () => (await GameDay.findOne().sort({ day: 1 }).select("day").lean())?.day ?? null;

const sumOf = (list: { plays: number; seconds: number }[]) =>
  list.reduce((t, r) => ({ plays: t.plays + r.plays, seconds: t.seconds + r.seconds }), { plays: 0, seconds: 0 });

/** One game's plays and time per day, compared with the days before, and what it earned. */
export async function gameStats(game: Id, developer: Id, count: number) {
  const days = lastDays(count);
  const before = lastDays(count, count);
  const [since, rows, earnings, income, estimates] = await Promise.all([
    recordedSince(),
    GameDay.find({ game, day: { $gte: before[0] } }).lean(),
    GameEarning.find({ game, developer }).select("month amountCents").sort({ month: 1 }).lean(),
    AdIncome.find({ day: { $gte: days[0] } }).select("day").lean(),
    GameDay.aggregate<{ _id: string; micros: number }>([
      { $match: { game, adMicros: { $gt: 0 } } },
      { $group: { _id: { $substrCP: ["$day", 0, 7] }, micros: { $sum: "$adMicros" } } },
    ]),
  ]);
  const share = (micros: number) => (micros * DEVELOPER_SHARE_PERCENT) / 100 / 1e4; // the developer's part, in cents
  const incomeKnown = new Set(income.map((d) => d.day));
  const confirmed = new Set(earnings.map((e) => e.month));
  const byDay = new Map(rows.map((r) => [r.day, r]));
  const read = (day: string) => ({ day, plays: byDay.get(day)?.plays ?? 0, seconds: byDay.get(day)?.seconds ?? 0 });
  return {
    since,
    days: days.map((day) => ({
      ...(since && day >= since ? read(day) : { day, plays: null, seconds: null }),
      estimatedCents: incomeKnown.has(day) && since && day >= since ? share(byDay.get(day)?.adMicros ?? 0) : null,
    })),
    total: sumOf(days.map(read)),
    previous: since && before[0] >= since ? sumOf(before.map(read)) : null,
    earnedCents: earnings.reduce((n, e) => n + e.amountCents, 0),
    // Months an admin hasn't confirmed yet
    pendingCents: Math.round(share(estimates.filter((e) => !confirmed.has(e._id)).reduce((n, e) => n + e.micros, 0))),
    months: earnings.map((e) => ({ month: e.month, amountCents: e.amountCents })),
  };
}

/** For the My Games list: each game's plays per day in the last 30 days, and its earnings so far. */
export async function gamesSummary(games: Id[], developer: Id) {
  const days = lastDays(30);
  const [since, rows, earned] = await Promise.all([
    recordedSince(),
    GameDay.find({ game: { $in: games }, day: { $gte: days[0] } }).lean(),
    GameEarning.aggregate<{ _id: Id; cents: number }>([
      { $match: { developer, game: { $in: games } } },
      { $group: { _id: "$game", cents: { $sum: "$amountCents" } } },
    ]),
  ]);
  const plays = new Map(rows.map((r) => [`${r.game} ${r.day}`, r.plays]));
  const cents = new Map(earned.map((e) => [String(e._id), e.cents]));
  const known = days.filter((d) => since && d >= since);
  return Object.fromEntries(games.map((g) => [
    String(g),
    { plays: known.map((d) => plays.get(`${g} ${d}`) ?? 0), earnedCents: cents.get(String(g)) ?? 0 },
  ]));
}
