import { Router, Request, Response } from "express";
import mongoose from "mongoose";
import Game from "../models/Game";
import User from "../models/User";
import GameEarning from "../models/GameEarning";
import Payout from "../models/Payout";
import { protect, adminOnly } from "../middleware/auth";
import { monthEstimate, syncAdIncome } from "../utils/adIncome";
import { inviterNames, referrerFor } from "../utils/referrals";
import { asyncHandler } from "../middleware/asyncHandler";
import {
  DEVELOPER_SHARE_PERCENT, REFERRAL_PERCENT, MIN_PAYOUT_CENTS, balanceOf, balances, developerPart, oneAtATime, statement,
} from "../utils/earnings";

// Admin side of developer earnings: monthly amounts per game, and payouts.
const router = Router();
router.use(protect, adminOnly);

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const MAX_CENTS = 1_000_000_00; // catches typing mistakes
const validId = (v: unknown): v is string => typeof v === "string" && mongoose.isValidObjectId(v);
const validCents = (v: unknown, min: number): v is number => Number.isInteger(v) && (v as number) >= min && (v as number) <= MAX_CENTS;
const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;

// GET /api/admin/earnings — every developer with their balance
router.get("/", asyncHandler(async (_req: Request, res: Response): Promise<void> => {
  const totals = await balances();
  const withGames = await Game.distinct("developer", { developer: { $ne: null } });
  const ids = [...new Set([...totals.keys(), ...withGames.map(String)])];
  const [users, invitedBy] = await Promise.all([
    User.find({ _id: { $in: ids } }).select("username email studioName"),
    inviterNames(ids),
  ]);
  const byId = new Map(users.map((u) => [String(u._id), u]));
  const developers = ids.map((id) => {
    const u = byId.get(id);
    return {
      _id: id,
      name: u ? u.studioName || u.username : "Deleted account",
      email: u?.email ?? "",
      invitedBy: invitedBy.get(id) ?? null,
      ...(totals.get(id) ?? { earnedCents: 0, paidCents: 0, balanceCents: 0 }),
    };
  });
  developers.sort((a, b) => b.balanceCents - a.balanceCents || a.name.localeCompare(b.name));
  res.json({ sharePercent: DEVELOPER_SHARE_PERCENT, minPayoutCents: MIN_PAYOUT_CENTS, developers });
}));

// GET /api/admin/earnings/months/:month — the developers' games, with what was entered for that month
router.get("/months/:month", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { month } = req.params;
  if (!MONTH.test(month)) { res.status(400).json({ message: "Invalid month" }); return; }
  const [games, entries] = await Promise.all([
    Game.find({ developer: { $ne: null } }).select("title slug thumbnail publisher").sort({ title: 1 }),
    GameEarning.find({ month }),
  ]);
  const byGame = new Map(entries.map((e) => [String(e.game), e]));
  const rows = games.map((g) => {
    const e = byGame.get(String(g._id));
    byGame.delete(String(g._id));
    return {
      game: g._id, title: g.title, thumbnail: g.thumbnail, publisher: g.publisher,
      netCents: e?.netCents ?? null, sharePercent: e?.sharePercent ?? DEVELOPER_SHARE_PERCENT,
      referralCents: e?.referralCents ?? 0,
    };
  });
  // Games deleted since then still show what they earned
  for (const e of byGame.values()) {
    rows.push({ game: e.game, title: `${e.gameTitle} (deleted)`, thumbnail: "", publisher: "", netCents: e.netCents, sharePercent: e.sharePercent, referralCents: e.referralCents ?? 0 });
  }
  res.json(rows);
}));

// GET /api/admin/earnings/months/:month/estimate — ads seen and estimated income per game, from AdSense
router.get("/months/:month/estimate", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!MONTH.test(req.params.month)) { res.status(400).json({ message: "Invalid month" }); return; }
  res.json(await monthEstimate(req.params.month));
}));

// POST /api/admin/earnings/sync — reads AdSense now instead of at the next automatic time
router.post("/sync", asyncHandler(async (_req: Request, res: Response): Promise<void> => {
  try {
    await syncAdIncome();
    res.json({ message: "Updated" });
  } catch (e) {
    res.status(502).json({ message: e instanceof Error ? e.message : "Could not read AdSense" });
  }
}));

// PUT /api/admin/earnings/months/:month/:gameId { netCents } — sets the amount; null removes it
router.put("/months/:month/:gameId", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { month, gameId } = req.params;
  const { netCents } = req.body as { netCents?: unknown };
  if (!MONTH.test(month) || month > new Date().toISOString().slice(0, 7)) {
    res.status(400).json({ message: "Choose this month or an earlier one" });
    return;
  }
  if (!validId(gameId)) { res.status(400).json({ message: "Invalid game" }); return; }
  if (netCents !== null && !validCents(netCents, 0)) {
    res.status(400).json({ message: `Enter an amount from $0 to ${money(MAX_CENTS)}` });
    return;
  }

  const [existing, game] = await Promise.all([GameEarning.findOne({ month, game: gameId }), Game.findById(gameId)]);
  const developer = existing?.developer ?? game?.developer;
  if (!developer) { res.status(404).json({ message: "This game has no developer account" }); return; }

  // A saved month keeps its referrer and share, whatever changed since
  const referrer = existing ? existing.referrer : await referrerFor(developer, month);

  const save = async () => {
    const entry = await GameEarning.findOne({ month, game: gameId });
    const sharePercent = entry?.sharePercent ?? DEVELOPER_SHARE_PERCENT;
    const referralPercent = entry?.referralPercent ?? REFERRAL_PERCENT;
    const amountCents = netCents === null ? 0 : developerPart(netCents as number, sharePercent);
    const referralCents = netCents === null || !referrer ? 0 : developerPart(netCents as number, referralPercent);
    // Money that was already paid out can't be taken back by lowering an old month
    const tooLow = async (id: typeof developer, change: number) => change < 0 && (await balanceOf(id)).balanceCents + change < 0;
    if (
      (await tooLow(developer, amountCents - (entry?.amountCents ?? 0))) ||
      (referrer && (await tooLow(referrer, referralCents - (entry?.referralCents ?? 0))))
    ) {
      res.status(409).json({ message: "This would make a balance negative: part of this amount has already been paid out." });
      return;
    }
    if (netCents === null) {
      await entry?.deleteOne();
    } else if (entry) {
      entry.set({ netCents, amountCents, referralCents, enteredBy: req.user!._id });
      await entry.save();
    } else {
      await GameEarning.create({
        game: gameId, developer, gameTitle: game!.title, month, netCents, sharePercent, amountCents, enteredBy: req.user!._id,
        ...(referrer ? { referrer, referralPercent, referralCents } : {}),
      });
    }
    res.json({ netCents, sharePercent, referralCents });
  };
  // Both balances change. Nobody can be invited by someone who joined after them, so this can't lock up.
  await oneAtATime(developer, () => (referrer ? oneAtATime(referrer, save) : save()));
}));

// DELETE /api/admin/earnings/developers/:id/referral — for an invitation that breaks the rules,
// like a second account of the same person. Saved months keep their bonus.
router.delete("/developers/:id/referral", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!validId(req.params.id)) { res.status(400).json({ message: "Invalid developer" }); return; }
  await User.updateOne({ _id: req.params.id }, { $unset: { referredBy: 1, referredAt: 1 } });
  res.json({ message: "Invitation removed" });
}));

// GET /api/admin/earnings/developers/:id — the same statement the developer sees
router.get("/developers/:id", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!validId(req.params.id)) { res.status(400).json({ message: "Invalid developer" }); return; }
  res.json(await statement(new mongoose.Types.ObjectId(req.params.id)));
}));

// POST /api/admin/earnings/payouts { developer, amountCents, paidAt, reference } — records money that was sent
router.post("/payouts", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { developer, amountCents, paidAt, reference } = req.body as Record<string, unknown>;
  if (!validId(developer)) { res.status(400).json({ message: "Invalid developer" }); return; }
  if (!validCents(amountCents, 1)) { res.status(400).json({ message: "Enter the amount that was paid" }); return; }
  const date = new Date(typeof paidAt === "string" ? paidAt : NaN);
  // A day of slack: the admin's date can be ahead of the server's
  if (Number.isNaN(date.getTime()) || date.getTime() > Date.now() + 24 * 60 * 60 * 1000) {
    res.status(400).json({ message: "Enter the date it was paid (not in the future)" });
    return;
  }
  const id = new mongoose.Types.ObjectId(developer);
  await oneAtATime(id, async () => {
    const { balanceCents } = await balanceOf(id);
    if (balanceCents < MIN_PAYOUT_CENTS) {
      res.status(409).json({ message: `The balance is ${money(balanceCents)}; payouts start at ${money(MIN_PAYOUT_CENTS)}.` });
      return;
    }
    if (amountCents > balanceCents) {
      res.status(409).json({ message: `The balance is only ${money(balanceCents)}.` });
      return;
    }
    const payout = await Payout.create({
      developer: id, amountCents, paidAt: date,
      reference: typeof reference === "string" ? reference.slice(0, 120) : "", enteredBy: req.user!._id,
    });
    res.status(201).json(payout);
  });
}));

// DELETE /api/admin/earnings/payouts/:id — for a payout recorded by mistake
router.delete("/payouts/:id", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!validId(req.params.id)) { res.status(400).json({ message: "Invalid payout" }); return; }
  const payout = await Payout.findByIdAndDelete(req.params.id);
  if (!payout) { res.status(404).json({ message: "Payout not found" }); return; }
  res.json({ message: "Payout removed" });
}));

export default router;
