import { Router, Request, Response } from "express";
import fs from "fs";
import path from "path";
import Submission, {
  ISubmission, ENGINES, DEVICES, ORIENTATIONS, GAME_FEATURES, SELF_CHECK_ITEMS,
} from "../models/Submission";
import { protect, developerOnly } from "../middleware/auth";
import { asyncHandler } from "../middleware/asyncHandler";
import { extractGameZip, GAMES_DIR } from "../utils/gameZip";
import { publishBuild, withBuildDir } from "../utils/storage";
import { runBuildChecks } from "../utils/buildCheck";
import { statement } from "../utils/earnings";
import { inviter, referrals } from "../utils/referrals";
import { gamesSummary, gameStats } from "../utils/plays";
import { receiveImage, receiveZip, publicGameUrl } from "../utils/uploads";
import {
  evaluateQa, submitBlockers, setStatus, addMessage, discardBuild,
} from "../utils/submissions";

const router = Router();
router.use(protect);

// Statuses in which the developer may change the submission. Editing a
// reviewed submission moves it back to draft so it must be re-submitted.
const EDITABLE = new Set(["draft", "changes_requested", "rejected", "approved"]);

const strList = (v: unknown, max = 20, allowed?: readonly string[]) =>
  Array.isArray(v)
    ? [...new Set(v.map((x) => String(x).trim()).filter((x) => x && (!allowed || allowed.includes(x))))].slice(0, max)
    : undefined;

// Copies only the fields a developer may set, with light validation.
function applyDetails(sub: ISubmission, body: Record<string, unknown>) {
  const text = (k: string, max: number) => {
    if (typeof body[k] === "string") (sub as unknown as Record<string, unknown>)[k] = (body[k] as string).trim().slice(0, max);
  };
  text("title", 80);
  text("description", 4000);
  text("instructions", 2000);
  text("category", 40);
  text("thumbnail", 500);
  text("publisher", 60);
  if (typeof body.previewVideo === "string") sub.previewVideo = body.previewVideo.trim().slice(0, 500) || undefined;
  if (typeof body.engine === "string" && (ENGINES as readonly string[]).includes(body.engine)) sub.engine = body.engine;
  if (typeof body.orientation === "string" && (ORIENTATIONS as readonly string[]).includes(body.orientation)) sub.orientation = body.orientation;
  const tags = strList(body.tags, 15);
  if (tags) sub.tags = tags.map((t) => t.slice(0, 30));
  const devices = strList(body.supportedDevices, 3, DEVICES);
  if (devices) sub.supportedDevices = devices;
  const languages = strList(body.languages, 30);
  if (languages) sub.languages = languages.map((l) => l.slice(0, 30));
  const features = strList(body.features, 20, GAME_FEATURES);
  if (features) sub.features = features;
  const genders = strList(body.genders, 5);
  if (genders) sub.genders = genders;
  const ageGroups = strList(body.ageGroups, 10);
  if (ageGroups) sub.ageGroups = ageGroups;
  for (const k of ["embedWidth", "embedHeight"] as const) {
    if (k in body) {
      const n = Number(body[k]);
      sub[k] = Number.isFinite(n) && n > 0 && n <= 10000 ? Math.round(n) : undefined;
    }
  }
}

async function loadOwn(req: Request, res: Response): Promise<ISubmission | null> {
  const sub = await Submission.findById(req.params.id);
  if (!sub || (!sub.developer.equals(req.user!._id as never) && req.user!.role !== "admin")) {
    res.status(404).json({ message: "Submission not found" });
    return null;
  }
  return sub;
}

function ensureEditable(sub: ISubmission, res: Response): boolean {
  if (!EDITABLE.has(sub.status)) {
    res.status(409).json({ message: "This submission is waiting for review. Withdraw it first to make changes." });
    return false;
  }
  return true;
}

function reopenIfReviewed(sub: ISubmission, req: Request) {
  if (sub.status !== "draft") setStatus(sub, "draft", req.user!._id as never, "Edited by developer");
}

const serialize = (sub: ISubmission) => ({ ...sub.toJSON(), blockers: submitBlockers(sub) });

// GET /api/developer/options — form options shared with the frontend
router.get("/options", (_req, res) => {
  res.json({ engines: ENGINES, devices: DEVICES, orientations: ORIENTATIONS, features: GAME_FEATURES, selfCheck: SELF_CHECK_ITEMS });
});

// GET /api/developer/invite/:code — who invited this player to become a developer
router.get("/invite/:code", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const by = await inviter(req.params.code);
  if (!by) { res.status(404).json({ message: "This invite link is not valid" }); return; }
  res.json({ name: by.name });
}));

// POST /api/developer/become { studioName, ref } — turns a player account into a developer account
router.post("/become", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const user = req.user!;
  if (user.role === "user") {
    user.role = "developer";
    // Only when joining for the first time: not after inviting others or being invited before
    const by = user.referredAt || user.referralCode ? null : await inviter(req.body.ref);
    if (by && String(by.id) !== String(user._id)) {
      user.referredBy = by.id;
      user.referredAt = new Date();
    }
  }
  if (typeof req.body.studioName === "string") user.studioName = req.body.studioName.trim().slice(0, 60) || undefined;
  await user.save();
  res.json(user);
}));

router.use(developerOnly);

// POST /api/developer/upload-image — thumbnail upload for developers
router.post("/upload-image", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  res.status(201).json({ url: await receiveImage(req, res) });
}));

// GET /api/developer/earnings — the developer's balance, monthly amounts per game and payouts
router.get("/earnings", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  res.json(await statement(req.user!._id as never));
}));

// GET /api/developer/referrals — invite code, invited developers and bonuses
router.get("/referrals", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  res.json(await referrals(req.user!._id as never));
}));

// GET /api/developer/submissions — the developer's own submissions
router.get("/submissions", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const subs = await Submission.find({ developer: req.user!._id })
    .select("title thumbnail status category engine updatedAt submittedAt game build.checkStatus qa.status")
    .populate("game", "slug plays")
    .sort({ updatedAt: -1 });
  res.json(subs);
}));

// GET /api/developer/stats — plays per day and earnings of each of the developer's live games, by game id
router.get("/stats", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const developer = req.user!._id as never;
  const games = await Submission.distinct("game", { developer, game: { $ne: null } });
  res.json(await gamesSummary(games as never, developer));
}));

// POST /api/developer/submissions — create a draft
router.post("/submissions", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (typeof req.body.title !== "string" || !req.body.title.trim()) {
    res.status(400).json({ message: "Title is required" });
    return;
  }
  const sub = new Submission({ developer: req.user!._id, publisher: req.user!.studioName || req.user!.username });
  applyDetails(sub, req.body);
  setStatus(sub, "draft", req.user!._id as never, "Created");
  await sub.save();
  res.status(201).json(serialize(sub));
}));

// GET /api/developer/submissions/:id
router.get("/submissions/:id", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const sub = await loadOwn(req, res);
  if (!sub) return;
  await sub.populate("game", "slug plays");
  res.json(serialize(sub));
}));

// GET /api/developer/submissions/:id/stats?days=7|30|90 — plays, time played and earnings of a live game
router.get("/submissions/:id/stats", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const sub = await loadOwn(req, res);
  if (!sub) return;
  if (!sub.game) { res.status(404).json({ message: "This game is not live yet" }); return; }
  const days = [7, 30, 90].find((d) => d === Number(req.query.days)) ?? 30;
  res.json(await gameStats(sub.game as never, sub.developer as never, days));
}));

// PUT /api/developer/submissions/:id — update details / self-check
router.put("/submissions/:id", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const sub = await loadOwn(req, res);
  if (!sub || !ensureEditable(sub, res)) return;
  applyDetails(sub, req.body);
  const valid = SELF_CHECK_ITEMS.map((i) => i.id) as string[];
  const selfCheck = strList(req.body.selfCheck, 50, valid);
  if (selfCheck) sub.selfCheck = selfCheck;
  reopenIfReviewed(sub, req);
  await sub.save();
  res.json(serialize(sub));
}));

// DELETE /api/developer/submissions/:id — only while it has never been published
router.delete("/submissions/:id", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const sub = await loadOwn(req, res);
  if (!sub) return;
  if (sub.game) {
    res.status(409).json({ message: "This game is live. Ask an admin to remove it." });
    return;
  }
  if (!ensureEditable(sub, res)) return;
  await discardBuild(sub, sub.build?.url);
  await sub.deleteOne();
  res.json({ message: "Submission deleted" });
}));

// POST /api/developer/submissions/:id/build — upload the game ZIP, extract and run automated checks
router.post("/submissions/:id/build", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const sub = await loadOwn(req, res);
  if (!sub || !ensureEditable(sub, res)) return;
  const file = await receiveZip(req, res);
  try {
    const { folder, entry } = await extractGameZip(file.path);
    const report = await runBuildChecks(path.join(GAMES_DIR, folder), entry);
    await publishBuild(folder, entry); // uploads to R2 when STORAGE_DRIVER=r2
    const previousUrl = sub.build?.url;
    sub.build = {
      folder, entry,
      url: publicGameUrl(req, folder, entry),
      originalName: file.originalname.slice(0, 200),
      uploadedAt: new Date(),
      ...report,
    };
    sub.qa = undefined; // a new build must be tested again
    sub.selfCheck = sub.selfCheck.filter((i) => i === "rights"); // and checked again
    reopenIfReviewed(sub, req);
    await sub.save();
    await discardBuild(sub, previousUrl);
    res.status(201).json(serialize(sub));
  } finally {
    fs.promises.rm(file.path, { force: true }).catch(() => {});
  }
}));

// POST /api/developer/submissions/:id/recheck — re-run automated checks on the current build
router.post("/submissions/:id/recheck", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const sub = await loadOwn(req, res);
  if (!sub) return;
  if (!sub.build) { res.status(400).json({ message: "Upload a build first" }); return; }
  const { entry } = sub.build;
  const report = await withBuildDir(sub.build.folder, (dir) => runBuildChecks(dir, entry));
  Object.assign(sub.build, report);
  sub.markModified("build");
  await sub.save();
  res.json(serialize(sub));
}));

// POST /api/developer/submissions/:id/qa — store the result of an in-browser test run
router.post("/submissions/:id/qa", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const sub = await loadOwn(req, res);
  if (!sub) return;
  if (!sub.build) { res.status(400).json({ message: "Upload a build first" }); return; }
  if (req.body.buildFolder !== sub.build.folder) {
    res.status(409).json({ message: "The build changed while you were testing. Run the test again." });
    return;
  }
  // Admins can test any submission without changing its status; developers only while editable
  if (req.user!.role !== "admin" && !ensureEditable(sub, res)) return;
  sub.qa = evaluateQa(req.body, sub.build.folder);
  await sub.save();
  res.json(serialize(sub));
}));

// POST /api/developer/submissions/:id/submit — send for moderation
router.post("/submissions/:id/submit", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const sub = await loadOwn(req, res);
  if (!sub) return;
  if (sub.status !== "draft") {
    res.status(409).json({ message: "Only drafts can be submitted" });
    return;
  }
  const blockers = submitBlockers(sub);
  if (blockers.length) {
    res.status(400).json({ message: `Not ready to submit: ${blockers.join("; ")}`, blockers });
    return;
  }
  sub.submittedAt = new Date();
  setStatus(sub, "submitted", req.user!._id as never);
  if (typeof req.body.note === "string" && req.body.note.trim()) addMessage(sub, req.user!, req.body.note.trim());
  await sub.save();
  res.json(serialize(sub));
}));

// POST /api/developer/submissions/:id/withdraw — pull back a submission that is not yet reviewed
router.post("/submissions/:id/withdraw", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const sub = await loadOwn(req, res);
  if (!sub) return;
  if (sub.status !== "submitted") {
    res.status(409).json({ message: "Only submissions waiting in the queue can be withdrawn" });
    return;
  }
  setStatus(sub, "draft", req.user!._id as never, "Withdrawn by developer");
  await sub.save();
  res.json(serialize(sub));
}));

// POST /api/developer/submissions/:id/messages — message the moderators
router.post("/submissions/:id/messages", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const sub = await loadOwn(req, res);
  if (!sub) return;
  const text = typeof req.body.text === "string" ? req.body.text.trim() : "";
  if (!text) { res.status(400).json({ message: "Message is empty" }); return; }
  addMessage(sub, req.user!, text);
  await sub.save();
  res.status(201).json(serialize(sub));
}));

export default router;
