import mongoose from "mongoose";
import { randomInt } from "crypto";
import User, { IUser } from "../models/User";
import { REFERRAL_MONTHS, REFERRAL_PERCENT, bonusMonths } from "./earnings";

/*
 * Refer & earn: a developer shares a link with their code. Whoever becomes a developer through it
 * has them as `referredBy`, and they get REFERRAL_PERCENT of the net revenue of that developer's
 * games for REFERRAL_MONTHS calendar months. It is paid from Mazaa's half, never from the
 * invited developer's part, and is stored with each GameEarning.
 */

type Id = mongoose.Types.ObjectId;
const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // none that look alike

const nameOf = (u: Pick<IUser, "studioName" | "username">) => u.studioName || u.username;

/** "2026-12" + 1 → "2027-01" */
function addMonths(month: string, n: number) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
}
const lastMonth = (joined: Date) => addMonths(joined.toISOString().slice(0, 7), REFERRAL_MONTHS - 1);

async function codeOf(user: Id): Promise<string> {
  for (let tries = 0; ; tries++) {
    const existing = await User.findById(user).select("referralCode");
    if (existing?.referralCode) return existing.referralCode;
    const code = Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join("");
    try {
      await User.updateOne({ _id: user, referralCode: { $exists: false } }, { $set: { referralCode: code } });
    } catch (e) {
      if (tries > 4) throw e; // someone else has this code: try another
    }
  }
}

/** The developer a code belongs to, or null */
export async function inviter(code: unknown) {
  if (typeof code !== "string" || !/^[A-Z0-9]{8}$/.test(code)) return null;
  const user = await User.findOne({ referralCode: code, role: { $ne: "user" } }).select("username studioName");
  return user && { id: user._id as Id, name: nameOf(user) };
}

/** Who gets a bonus from this developer's games in this month, or null */
export async function referrerFor(developer: Id, month: string) {
  const dev = await User.findById(developer).select("referredBy referredAt");
  if (!dev?.referredBy || !dev.referredAt) return null;
  if (month < dev.referredAt.toISOString().slice(0, 7) || month > lastMonth(dev.referredAt)) return null;
  return dev.referredBy;
}

/** Names of the developers who invited these developers, by developer id */
export async function inviterNames(developers: unknown[]) {
  const devs = await User.find({ _id: { $in: developers }, referredBy: { $exists: true } })
    .select("referredBy").populate<{ referredBy: IUser | null }>("referredBy", "username studioName");
  return new Map(devs.flatMap((d) => (d.referredBy ? [[String(d._id), nameOf(d.referredBy)] as const] : [])));
}

/** Everything on the portal's Refer & Earn page */
export async function referrals(developer: Id) {
  const [code, invited, months] = await Promise.all([
    codeOf(developer),
    User.find({ referredBy: developer }).select("username studioName referredAt").sort({ referredAt: -1 }),
    bonusMonths(developer),
  ]);
  return {
    code,
    percent: REFERRAL_PERCENT,
    months: REFERRAL_MONTHS,
    earnedCents: months.reduce((n, m) => n + m.amountCents, 0),
    invited: invited.map((u) => ({ _id: u._id, name: nameOf(u), joinedAt: u.referredAt, until: lastMonth(u.referredAt!) })),
    earnings: months,
  };
}
