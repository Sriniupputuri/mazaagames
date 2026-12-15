import { Router, Request, Response } from "express";
import Submission, { SUBMISSION_STATUSES } from "../models/Submission";
import User from "../models/User";
import { protect, adminOnly } from "../middleware/auth";
import { asyncHandler } from "../middleware/asyncHandler";
import { runBuildChecks } from "../utils/buildCheck";
import { withBuildDir } from "../utils/storage";
import { submitBlockers, setStatus, addMessage, publishSubmission } from "../utils/submissions";

// Mounted at /api/admin/submissions
const router = Router();
router.use(protect, adminOnly);

const REVIEWABLE = new Set(["submitted", "in_review"]);

async function load(req: Request, res: Response) {
  const sub = await Submission.findById(req.params.id);
  if (!sub) res.status(404).json({ message: "Submission not found" });
  return sub;
}

async function respond(res: Response, sub: InstanceType<typeof Submission>) {
  await sub.populate([
    { path: "developer", select: "username email studioName createdAt" },
    { path: "reviewer", select: "username" },
    { path: "game", select: "slug plays" },
  ]);
  res.json({ ...sub.toJSON(), blockers: submitBlockers(sub) });
}

// GET /api/admin/submissions?status=&page=&limit=&search=
router.get("/", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const filter: Record<string, unknown> = {};
  const status = String(req.query.status || "");
  if (status === "queue") filter.status = { $in: ["submitted", "in_review"] };
  else if ((SUBMISSION_STATUSES as readonly string[]).includes(status)) filter.status = status;
  else filter.status = { $ne: "draft" }; // drafts are private to the developer until submitted
  if (req.query.search) {
    filter.title = { $regex: String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  }

  const [data, total, counts] = await Promise.all([
    Submission.find(filter)
      .select("title thumbnail status category engine submittedAt updatedAt developer game build.checkStatus qa.status")
      .populate("developer", "username studioName")
      .sort({ submittedAt: 1, updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Submission.countDocuments(filter),
    Submission.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
  ]);
  const byStatus = Object.fromEntries(counts.map((c: { _id: string; n: number }) => [c._id, c.n]));
  res.json({ data, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)), counts: byStatus });
}));

// GET /api/admin/submissions/:id
router.get("/:id", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const sub = await load(req, res);
  if (sub) await respond(res, sub);
}));

// POST /api/admin/submissions/:id/review — claim it and start reviewing
router.post("/:id/review", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const sub = await load(req, res);
  if (!sub) return;
  if (sub.status !== "submitted") { res.status(409).json({ message: "Only submitted games can be taken into review" }); return; }
  sub.reviewer = req.user!._id as never;
  setStatus(sub, "in_review", req.user!._id as never);
  addMessage(sub, null, `${req.user!.username} started reviewing your game.`);
  await sub.save();
  await respond(res, sub);
}));

// POST /api/admin/submissions/:id/recheck — re-run the automated build checks
router.post("/:id/recheck", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const sub = await load(req, res);
  if (!sub) return;
  if (!sub.build) { res.status(400).json({ message: "No build uploaded" }); return; }
  const { entry } = sub.build;
  Object.assign(sub.build, await withBuildDir(sub.build.folder, (dir) => runBuildChecks(dir, entry)));
  sub.markModified("build");
  await sub.save();
  await respond(res, sub);
}));

// POST /api/admin/submissions/:id/approve — publish (or update) the game on the portal
router.post("/:id/approve", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const sub = await load(req, res);
  if (!sub) return;
  if (!REVIEWABLE.has(sub.status)) { res.status(409).json({ message: "Only submitted games can be approved" }); return; }
  if (!sub.build) { res.status(400).json({ message: "The submission has no build" }); return; }
  if (sub.build.checkStatus === "fail" && req.body.override !== true) {
    res.status(400).json({ message: "The build has failed checks. Request changes, or approve with override." });
    return;
  }
  // The reviewer must play the build before it goes live: either in the QA tool
  // ("qa", the review page reports a finished run) or by hand ("manual").
  const tested = req.body.reviewerTested;
  if (tested !== "qa" && tested !== "manual") {
    res.status(400).json({ message: "Test the game before approving: run it in the QA tool, or confirm you played it." });
    return;
  }
  // Moderators may tweak catalog placement on approval
  if (typeof req.body.category === "string" && req.body.category.trim()) sub.category = req.body.category.trim();

  const developer = await User.findById(sub.developer);
  const isUpdate = !!sub.game;
  const game = await publishSubmission(sub, developer);
  if (typeof req.body.featured === "boolean") { game.featured = req.body.featured; await game.save(); }

  sub.reviewer = req.user!._id as never;
  const how = tested === "qa" ? "tested in the QA tool" : "tested manually";
  setStatus(sub, "approved", req.user!._id as never,
    `Reviewer ${how}${sub.build.checkStatus === "fail" ? "; approved despite failed build checks" : ""}`);
  const note = typeof req.body.message === "string" ? req.body.message.trim() : "";
  addMessage(sub, null, `${isUpdate ? "Your update is live" : "Your game is published"} at /games/${game.slug}.`);
  if (note) addMessage(sub, req.user!, note);
  await sub.save();
  await respond(res, sub);
}));

// POST /api/admin/submissions/:id/request-changes  { message }
// POST /api/admin/submissions/:id/reject           { message }
for (const [action, status, verb] of [
  ["request-changes", "changes_requested", "requested changes"],
  ["reject", "rejected", "rejected the game"],
] as const) {
  router.post(`/:id/${action}`, asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const sub = await load(req, res);
    if (!sub) return;
    if (!REVIEWABLE.has(sub.status)) { res.status(409).json({ message: "Only submitted games can be moderated" }); return; }
    const message = typeof req.body.message === "string" ? req.body.message.trim() : "";
    if (!message) { res.status(400).json({ message: "Tell the developer why" }); return; }
    sub.reviewer = req.user!._id as never;
    setStatus(sub, status, req.user!._id as never, message.slice(0, 300));
    addMessage(sub, null, `${req.user!.username} ${verb}.`);
    addMessage(sub, req.user!, message);
    await sub.save();
    await respond(res, sub);
  }));
}

// POST /api/admin/submissions/:id/messages
router.post("/:id/messages", asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const sub = await load(req, res);
  if (!sub) return;
  const text = typeof req.body.text === "string" ? req.body.text.trim() : "";
  if (!text) { res.status(400).json({ message: "Message is empty" }); return; }
  addMessage(sub, req.user!, text);
  await sub.save();
  await respond(res, sub);
}));

export default router;
