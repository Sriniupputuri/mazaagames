import mongoose from "mongoose";
import GameEarning from "../models/GameEarning";
import Payout from "../models/Payout";

// The terms developers see in the portal's guidelines: keep shared/data/earnings.ts the same.
// A new share applies to months entered from then on; months already entered keep theirs.
export const DEVELOPER_SHARE_PERCENT = 50;
export const MIN_PAYOUT_CENTS = 100_00;
// Refer & earn: part of the net revenue, and for how many calendar months (the month of joining is the first)
export const REFERRAL_PERCENT = 5;
export const REFERRAL_MONTHS = 12;

export const developerPart = (netCents: number, sharePercent: number) => Math.round((netCents * sharePercent) / 100);

type Id = mongoose.Types.ObjectId;

/** Earned (own games and referral bonuses), paid and what is still owed, per developer (or for one developer). */
export async function balances(developer?: Id) {
  const match = developer ? [{ $match: { developer } }] : [];
  const sum = [...match, { $group: { _id: "$developer", cents: { $sum: "$amountCents" } } }];
  const [earned, bonuses, paid] = await Promise.all([
    GameEarning.aggregate<{ _id: Id; cents: number }>(sum),
    GameEarning.aggregate<{ _id: Id; cents: number }>([
      { $match: developer ? { referrer: developer } : { referrer: { $exists: true } } },
      { $group: { _id: "$referrer", cents: { $sum: "$referralCents" } } },
    ]),
    Payout.aggregate<{ _id: Id; cents: number }>(sum),
  ]);
  const out = new Map<string, { earnedCents: number; paidCents: number; balanceCents: number }>();
  const row = (id: Id) => {
    const key = String(id);
    if (!out.has(key)) out.set(key, { earnedCents: 0, paidCents: 0, balanceCents: 0 });
    return out.get(key)!;
  };
  for (const e of earned) row(e._id).earnedCents = e.cents;
  for (const b of bonuses) row(b._id).earnedCents += b.cents;
  for (const p of paid) row(p._id).paidCents = p.cents;
  for (const b of out.values()) b.balanceCents = b.earnedCents - b.paidCents;
  return out;
}

export async function balanceOf(developer: Id) {
  return (await balances(developer)).get(String(developer)) ?? { earnedCents: 0, paidCents: 0, balanceCents: 0 };
}

/** Referral bonuses per month, newest first */
export const bonusMonths = (referrer: Id) =>
  GameEarning.aggregate<{ month: string; amountCents: number }>([
    { $match: { referrer, referralCents: { $gt: 0 } } },
    { $group: { _id: "$month", amountCents: { $sum: "$referralCents" } } },
    { $sort: { _id: -1 } },
    { $project: { _id: 0, month: "$_id", amountCents: 1 } },
  ]);

/** Everything a developer sees on the Earnings page. */
export async function statement(developer: Id) {
  const [totals, earnings, bonuses, payouts] = await Promise.all([
    balanceOf(developer),
    GameEarning.find({ developer }).select("game gameTitle month netCents sharePercent amountCents").sort({ month: -1, amountCents: -1 }),
    bonusMonths(developer),
    Payout.find({ developer }).select("amountCents paidAt reference").sort({ paidAt: -1 }),
  ]);
  return { sharePercent: DEVELOPER_SHARE_PERCENT, minPayoutCents: MIN_PAYOUT_CENTS, ...totals, earnings, bonuses, payouts };
}

// Changes to one developer's money run one after another, so that two at the same moment (a double
// click, two admins) can't both pass the balance check. Enough for one API process, as deployed.
const queues = new Map<string, Promise<unknown>>();
export function oneAtATime<T>(developer: Id | string, job: () => Promise<T>): Promise<T> {
  const key = String(developer);
  const run = (queues.get(key) ?? Promise.resolve()).then(job, job);
  const tail = run.catch(() => {});
  queues.set(key, tail);
  tail.then(() => { if (queues.get(key) === tail) queues.delete(key); });
  return run;
}
