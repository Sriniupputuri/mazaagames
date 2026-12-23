import { Router, Request, Response } from "express";
import mongoose from "mongoose";
import { body, validationResult } from "express-validator";
import Game from "../models/Game";
import User from "../models/User";
import Submission from "../models/Submission";
import GameIssue, { ISSUE_SOURCES, IssueSource, PLAYER_REASONS, AUTO_KINDS } from "../models/GameIssue";
import { protect, adminOnly } from "../middleware/auth";
import { asyncHandler } from "../middleware/asyncHandler";
import { addPlayTime, countAd, startPlay } from "../utils/plays";
import { removeUploadedGame } from "../utils/storage";

const router = Router();

// Toggles req.user's like/dislike on a game, keeping the two mutually
// exclusive (liking a previously-disliked game clears the dislike, and
// vice versa) and keeping Game.likes/dislikes in sync with the toggle.
async function toggleReaction(gameId: string, userId: string, action: "like" | "dislike") {
  const game = await Game.findById(gameId);
  if (!game) return null;
  const user = await User.findById(userId);
  if (!user) return null;

  const target = action === "like" ? "likedGames" : "dislikedGames";
  const opposite = action === "like" ? "dislikedGames" : "likedGames";

  const isActive = user[target].some((id) => id.toString() === gameId);
  const isOppositeActive = user[opposite].some((id) => id.toString() === gameId);

  if (isActive) {
    user[target] = user[target].filter((id) => id.toString() !== gameId);
    game[action === "like" ? "likes" : "dislikes"] = Math.max(0, game[action === "like" ? "likes" : "dislikes"] - 1);
  } else {
    user[target].push(new mongoose.Types.ObjectId(gameId));
    game[action === "like" ? "likes" : "dislikes"] += 1;
    if (isOppositeActive) {
      user[opposite] = user[opposite].filter((id) => id.toString() !== gameId);
      game[action === "like" ? "dislikes" : "likes"] = Math.max(0, game[action === "like" ? "dislikes" : "likes"] - 1);
    }
  }

  await user.save();
  await game.save();

  return {
    likes: game.likes,
    dislikes: game.dislikes,
    liked: user.likedGames.some((id) => id.toString() === gameId),
    disliked: user.dislikedGames.some((id) => id.toString() === gameId),
  };
}

// GET /api/games
router.get("/", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { category, search } = req.query as { category?: string; search?: string };
  const filter: Record<string, unknown> = {};
  if (category && category !== "All") filter.category = category;
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: "i" } },
      { tags:  { $regex: search, $options: "i" } },
    ];
  }
  const games = await Game.find(filter).sort({ featured: -1, plays: -1 });
  res.json(games);
}));

// GET /api/games/:slug
router.get("/:slug", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const game = await Game.findOne({ slug: req.params.slug });
  if (!game) { res.status(404).json({ message: "Game not found" }); return; }
  res.json(game);
}));

// POST /api/games/:id/like
router.post("/:id/like", protect, asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const result = await toggleReaction(req.params.id, req.user!._id.toString(), "like");
  if (!result) { res.status(404).json({ message: "Game not found" }); return; }
  res.json(result);
}));

// POST /api/games/:id/dislike
router.post("/:id/dislike", protect, asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const result = await toggleReaction(req.params.id, req.user!._id.toString(), "dislike");
  if (!result) { res.status(404).json({ message: "Game not found" }); return; }
  res.json(result);
}));

// POST /api/games/:id/play: "Play Now" was pressed. Public: counts everyone, signed in or not.
router.post("/:id/play", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const play = await startPlay(req.params.id, req.ip ?? "unknown");
  if (!play) { res.status(404).json({ message: "Game not found" }); return; }
  if (play === "limited") { res.status(429).json({ message: "Too many plays. Please try again later." }); return; }
  res.status(201).json({ play });
}));

// POST /api/games/:id/ad-seen: an ad was on screen for a second on the game's page (public, sent as a beacon)
router.post("/:id/ad-seen", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const found = await countAd(req.params.id, req.ip ?? "unknown");
  res.status(found ? 204 : 404).end();
}));

// POST /api/games/plays/:play/time/:seconds: time played since the last call. Everything is in the
// address because the browser sends it while the page closes (sendBeacon), when a JSON body can't be sent.
router.post("/plays/:play/time/:seconds", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await addPlayTime(req.params.play, Number(req.params.seconds));
  res.status(204).end();
}));

// ── Problem reports from the public player ─────────────────────────────
// Small in-memory limiter per IP so one page (or one attacker) cannot flood the
// issues collection. Good enough for a single API process.
const reportHits = new Map<string, { n: number; reset: number }>();
const REPORT_LIMITS = { auto: 30, player: 5 } as const; // per 10 minutes
const REPORT_WINDOW_MS = 10 * 60 * 1000;

function allowReport(ip: string, source: IssueSource): boolean {
  const key = `${source}:${ip}`;
  const now = Date.now();
  const hit = reportHits.get(key);
  if (!hit || hit.reset < now) {
    if (reportHits.size > 10000) {
      for (const [k, v] of reportHits) if (v.reset < now) reportHits.delete(k);
    }
    reportHits.set(key, { n: 1, reset: now + REPORT_WINDOW_MS });
    return true;
  }
  return ++hit.n <= REPORT_LIMITS[source];
}

// Strips the per-build folder, query strings and line/col numbers so the same
// error from every player is grouped into one issue.
function normalizeAutoMessage(message: string): string {
  return message
    .replace(/https?:\/\/[^\s)]*\/uploads\/games\/[0-9a-f-]{36}\//gi, "")
    .replace(/\?[^\s)]*/g, "")
    .replace(/:\d+(:\d+)?\)/g, ")")
    .trim()
    .slice(0, 300);
}

// POST /api/games/:id/issues  { source: "auto"|"player", kind, message?, details? }
// Public: players do not need to be logged in to report a broken game.
router.post("/:id/issues", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const source = req.body.source as IssueSource;
  if (!(ISSUE_SOURCES as readonly string[]).includes(source)) {
    res.status(400).json({ message: "Invalid source" });
    return;
  }
  const kind = String(req.body.kind ?? "");
  const allowedKinds: readonly string[] = source === "player" ? PLAYER_REASONS : AUTO_KINDS;
  if (!allowedKinds.includes(kind)) {
    res.status(400).json({ message: "Invalid problem type" });
    return;
  }
  if (!mongoose.isValidObjectId(req.params.id) || !(await Game.exists({ _id: req.params.id }))) {
    res.status(404).json({ message: "Game not found" });
    return;
  }
  if (!allowReport(req.ip ?? "unknown", source)) {
    res.status(429).json({ message: "Too many reports. Please try again later." });
    return;
  }

  const message = source === "auto" ? normalizeAutoMessage(String(req.body.message ?? "")) : "";
  const detail = String(source === "player" ? req.body.details ?? "" : req.body.message ?? "").trim().slice(0, 500);
  const now = new Date();

  await GameIssue.findOneAndUpdate(
    { game: req.params.id, source, kind, message, resolved: false },
    {
      $inc: { count: 1 },
      $set: { lastSeen: now },
      $setOnInsert: { firstSeen: now },
      ...(detail ? { $push: { samples: { $each: [{ text: detail, at: now }], $slice: -10 } } } : {}),
    },
    { upsert: true }
  );
  res.status(201).json({ message: "Thanks, the report was sent." });
}));

// POST /api/games — admin
router.post(
  "/",
  protect,
  adminOnly,
  [
    body("title").trim().notEmpty().withMessage("Title required"),
    body("slug").trim().notEmpty().withMessage("Slug required"),
    body("description").trim().notEmpty().withMessage("Description required"),
    body("thumbnail").trim().notEmpty().withMessage("Thumbnail required"),
    body("embedUrl").notEmpty().withMessage("Embed URL required"),
    body("category").notEmpty().withMessage("Category required"),
  ],
  asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) { res.status(400).json({ message: errors.array()[0].msg }); return; }
    const existing = await Game.findOne({ slug: req.body.slug });
    if (existing) { res.status(409).json({ message: "Slug already exists" }); return; }
    const game = await Game.create(req.body);
    res.status(201).json(game);
  })
);

// PUT /api/games/:id — admin
router.put("/:id", protect, adminOnly, asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const before = await Game.findById(req.params.id).select("embedUrl");
  const game = await Game.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!game) { res.status(404).json({ message: "Game not found" }); return; }
  // A replaced uploaded game leaves its old extracted folder behind; clean it up
  if (before && before.embedUrl !== game.embedUrl) await removeUploadedGame(before.embedUrl);
  res.json(game);
}));

// DELETE /api/games/:id — admin
router.delete("/:id", protect, adminOnly, asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const game = await Game.findByIdAndDelete(req.params.id);
  if (!game) { res.status(404).json({ message: "Game not found" }); return; }
  await removeUploadedGame(game.embedUrl);
  await GameIssue.deleteMany({ game: game._id });
  // A game published from a developer submission: detach it and send the submission back to draft
  if (game.submission) {
    const sub = await Submission.findById(game.submission);
    if (sub) {
      sub.game = undefined;
      if (sub.build?.url === game.embedUrl) sub.build = undefined;
      sub.status = "draft";
      sub.history.push({ status: "draft", by: req.user!._id as never, note: "Published game removed by an admin", at: new Date() });
      sub.messages.push({ author: undefined as never, authorName: "Mazaa Games", authorRole: "system", text: "Your published game was removed from the portal by an admin.", createdAt: new Date() });
      await sub.save();
    }
  }
  res.json({ message: "Game deleted" });
}));

export default router;
