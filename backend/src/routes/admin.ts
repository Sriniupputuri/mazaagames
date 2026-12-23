import { Router, Request, Response } from "express";
import fs from "fs";
import path from "path";
import Game from "../models/Game";
import User from "../models/User";
import Category from "../models/Category";
import Submission from "../models/Submission";
import GameIssue from "../models/GameIssue";
import { protect, adminOnly } from "../middleware/auth";
import { asyncHandler } from "../middleware/asyncHandler";
import { extractGameZip, GAMES_DIR } from "../utils/gameZip";
import { publishBuild, removeBuild } from "../utils/storage";
import { runBuildChecks } from "../utils/buildCheck";
import { receiveImage, receiveVideo, receiveZip, publicGameUrl } from "../utils/uploads";

const router = Router();

// All admin routes require auth + admin role
router.use(protect, adminOnly);

// POST /api/admin/upload — accepts a single "image" file, returns its public URL
router.post("/upload", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  res.status(201).json({ url: await receiveImage(req, res) });
}));

// POST /api/admin/upload-video — accepts a single "video" file (preview trailer), returns its public URL
router.post("/upload-video", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  res.status(201).json({ url: await receiveVideo(req, res) });
}));

// POST /api/admin/upload-game[?force=1] — accepts a single "game" ZIP, extracts it and runs the
// same automated build checks as developer uploads. A build with failed checks is discarded
// (422 with the report) unless the admin re-uploads it with ?force=1.
router.post("/upload-game", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const file = await receiveZip(req, res);
  try {
    const { folder, entry } = await extractGameZip(file.path);
    const { checks, checkStatus } = await runBuildChecks(path.join(GAMES_DIR, folder), entry);
    if (checkStatus === "fail" && req.query.force !== "1") {
      await removeBuild(folder);
      res.status(422).json({ message: "The build failed automated checks", checks, checkStatus });
      return;
    }
    await publishBuild(folder, entry); // uploads to R2 when STORAGE_DRIVER=r2
    res.status(201).json({ url: publicGameUrl(req, folder, entry), checks, checkStatus });
  } finally {
    fs.promises.rm(file.path, { force: true }).catch(() => {});
  }
}));

// GET /api/admin/stats — everything the dashboard shows, in one round trip
router.get("/stats", asyncHandler(async (_req: Request, res: Response): Promise<void> => {
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [
    totalGames, totalUsers, totalCategories, totals, pendingSubmissions,
    totalDevelopers, newUsers7d, newGames7d, topGames, playsByCategory, recentUsers, queue, submissionCounts,
  ] = await Promise.all([
    Game.countDocuments(),
    User.countDocuments(),
    Category.countDocuments(),
    Game.aggregate([{ $group: { _id: null, plays: { $sum: "$plays" }, likes: { $sum: "$likes" } } }]),
    Submission.countDocuments({ status: { $in: ["submitted", "in_review"] } }),
    User.countDocuments({ role: "developer" }),
    User.countDocuments({ createdAt: { $gte: weekAgo } }),
    Game.countDocuments({ createdAt: { $gte: weekAgo } }),
    Game.find().sort({ plays: -1 }).limit(5).select("title slug thumbnail plays likes category"),
    Game.aggregate([
      { $group: { _id: "$category", plays: { $sum: "$plays" }, games: { $sum: 1 } } },
      { $sort: { plays: -1 } },
      { $project: { _id: 0, category: "$_id", plays: 1, games: 1 } },
    ]),
    User.find().sort({ createdAt: -1 }).limit(5).select("username email role avatar createdAt"),
    Submission.find({ status: { $in: ["submitted", "in_review"] } })
      .sort({ submittedAt: 1 })
      .limit(5)
      .select("title thumbnail status submittedAt developer build.checkStatus qa.status")
      .populate("developer", "username studioName"),
    Submission.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
  ]);
  const openIssues = await GameIssue.countDocuments({ resolved: false });
  res.json({
    openIssues,
    totalGames,
    totalUsers,
    totalCategories,
    totalPlays: totals[0]?.plays ?? 0,
    totalLikes: totals[0]?.likes ?? 0,
    pendingSubmissions,
    totalDevelopers,
    newUsers7d,
    newGames7d,
    topGames,
    playsByCategory,
    recentUsers,
    queue,
    submissionCounts: Object.fromEntries(submissionCounts.map((c: { _id: string; n: number }) => [c._id, c.n])),
  });
}));

// GET /api/admin/games — paginated, for the admin table
router.get("/games", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(1000, Math.max(1, Number(req.query.limit) || 10));
  const { search, category } = req.query as { search?: string; category?: string };

  const filter: Record<string, unknown> = {};
  if (category && category !== "All") filter.category = category;
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: "i" } },
      { tags: { $regex: search, $options: "i" } },
    ];
  }

  const [data, total] = await Promise.all([
    Game.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Game.countDocuments(filter),
  ]);

  res.json({ data, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) });
}));

// GET /api/admin/categories — paginated, for the admin table
router.get("/categories", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(1000, Math.max(1, Number(req.query.limit) || 20));
  const { search, section } = req.query as { search?: string; section?: string };

  const filter: Record<string, unknown> = {};
  if (section && section !== "all") filter.section = section;
  if (search) filter.label = { $regex: search, $options: "i" };

  const [data, total] = await Promise.all([
    Category.find(filter).sort({ section: 1, order: 1 }).skip((page - 1) * limit).limit(limit),
    Category.countDocuments(filter),
  ]);

  res.json({ data, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) });
}));

// GET /api/admin/users — paginated, for the admin table
router.get("/users", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(1000, Math.max(1, Number(req.query.limit) || 10));
  const { search } = req.query as { search?: string };

  const filter: Record<string, unknown> = {};
  if (search) {
    filter.$or = [
      { username: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
    ];
  }

  const [data, total] = await Promise.all([
    User.find(filter).select("-password").sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    User.countDocuments(filter),
  ]);

  res.json({ data, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) });
}));

// GET /api/admin/issues?status=open|resolved&source=auto|player&page=&limit=
// Problems with live games: automatic error reports and player reports.
router.get("/issues", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const filter: Record<string, unknown> = { resolved: req.query.status === "resolved" };
  if (req.query.source === "auto" || req.query.source === "player") filter.source = req.query.source;

  const [data, total, open] = await Promise.all([
    GameIssue.find(filter)
      .sort({ lastSeen: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("game", "title slug thumbnail embedUrl"),
    GameIssue.countDocuments(filter),
    GameIssue.countDocuments({ resolved: false }),
  ]);
  res.json({ data, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)), open });
}));

// PATCH /api/admin/issues/:id  { resolved: boolean }
router.patch("/issues/:id", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const resolved = req.body.resolved === true;
  const issue = await GameIssue.findById(req.params.id);
  if (!issue) { res.status(404).json({ message: "Issue not found" }); return; }
  if (!resolved) {
    // Reopening: merge into an open issue for the same problem if one appeared since
    const open = await GameIssue.findOne({ game: issue.game, source: issue.source, kind: issue.kind, message: issue.message, resolved: false });
    if (open) {
      open.count += issue.count;
      open.firstSeen = issue.firstSeen < open.firstSeen ? issue.firstSeen : open.firstSeen;
      await open.save();
      await issue.deleteOne();
      res.json(open);
      return;
    }
  }
  issue.resolved = resolved;
  issue.resolvedAt = resolved ? new Date() : undefined;
  await issue.save();
  res.json(issue);
}));

// PATCH /api/admin/users/:id/role
router.patch("/users/:id/role", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (req.params.id === req.user!._id.toString()) {
    res.status(400).json({ message: "Cannot change your own role" });
    return;
  }
  if (!["user", "developer", "admin"].includes(req.body.role)) {
    res.status(400).json({ message: "Invalid role" });
    return;
  }
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { role: req.body.role },
    { new: true, runValidators: true }
  ).select("-password");
  if (!user) { res.status(404).json({ message: "User not found" }); return; }
  res.json(user);
}));

export default router;
