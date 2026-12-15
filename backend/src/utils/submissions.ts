import mongoose from "mongoose";
import Game from "../models/Game";
import { IUser } from "../models/User";
import {
  ISubmission, IQaReport, ICheckItem, SubmissionStatus, SELF_CHECK_ITEMS,
} from "../models/Submission";
import { removeUploadedGame } from "./storage";

const num = (v: unknown, max = 1e9): number | undefined => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.min(n, max) : undefined;
};
const str = (v: unknown, max = 500) => String(v ?? "").slice(0, max);

/**
 * Turns the raw metrics the in-browser QA tool collected into a stored report
 * with pass/warn/fail findings. The client only reports measurements; the
 * verdict is always computed here.
 */
export function evaluateQa(raw: Record<string, unknown>, buildFolder: string): IQaReport {
  const loaded = raw.loaded === true;
  const loadTimeMs = num(raw.loadTimeMs, 600000);
  const readyTimeMs = num(raw.readyTimeMs, 600000);
  const avgFps = num(raw.avgFps, 1000);
  const peakMemoryMb = num(raw.peakMemoryMb, 100000);
  const jsErrors = num(raw.jsErrors, 100000) ?? 0;
  const resourceErrors = num(raw.resourceErrors, 100000) ?? 0;
  const consoleErrors = num(raw.consoleErrors, 100000) ?? 0;
  const bridgeDetected = raw.bridgeDetected === true;
  const gameReadySignal = raw.gameReadySignal === true;
  const canvasCount = num(raw.canvasCount, 1000) ?? 0;
  const adCalls = Array.isArray(raw.adCalls) ? raw.adCalls.slice(0, 50).map((a) => str(a, 40)) : [];
  const log = Array.isArray(raw.log)
    ? raw.log.slice(-200).map((l: { kind?: unknown; message?: unknown; t?: unknown }) => ({
        kind: str(l?.kind, 30), message: str(l?.message, 500), t: num(l?.t, 600000),
      }))
    : [];

  const findings: ICheckItem[] = [];
  const add = (id: string, label: string, status: ICheckItem["status"], message: string) =>
    findings.push({ id, label, status, message });

  add("loaded", "Game loads", loaded ? "pass" : "fail",
    loaded ? "The game page loaded inside the player." : "The game page never finished loading.");

  if (loadTimeMs !== undefined) {
    const s = (loadTimeMs / 1000).toFixed(1);
    add("load_time", "Load time", loadTimeMs > 30000 ? "fail" : loadTimeMs > 10000 ? "warn" : "pass",
      loadTimeMs > 10000 ? `Took ${s}s to load; aim for under 10s.` : `Loaded in ${s}s.`);
  }

  add("js_errors", "No JavaScript errors", jsErrors > 0 ? "fail" : "pass",
    jsErrors > 0 ? `${jsErrors} uncaught JavaScript error(s) were thrown. See the log.` : "No uncaught errors.");
  add("resource_errors", "All files load", resourceErrors > 0 ? "warn" : "pass",
    resourceErrors > 0 ? `${resourceErrors} file or network request(s) failed. See the log.` : "Every requested file loaded.");
  add("console_errors", "Clean console", consoleErrors > 0 ? "warn" : "pass",
    consoleErrors > 0 ? `${consoleErrors} console.error message(s) were logged.` : "No console errors.");

  if (avgFps !== undefined) {
    add("fps", "Frame rate", avgFps < 20 ? "warn" : "pass",
      avgFps < 20 ? `Average ${avgFps.toFixed(0)} FPS; the game may feel laggy.` : `Average ${avgFps.toFixed(0)} FPS.`);
  }
  if (peakMemoryMb !== undefined) {
    add("memory", "Memory use", peakMemoryMb > 2048 ? "fail" : peakMemoryMb > 1024 ? "warn" : "pass",
      `Peak JavaScript heap ${peakMemoryMb.toFixed(0)} MB${peakMemoryMb > 2048 ? " (limit 2 GB)" : ""}.`);
  }

  if (bridgeDetected) {
    add("game_ready", "Sends game_ready", gameReadySignal ? "pass" : "warn",
      gameReadySignal
        ? "Playgama Bridge reported game_ready."
        : "Playgama Bridge is loaded but the game never sent game_ready (bridge.platform.sendMessage('game_ready')).");
  } else {
    add("game_ready", "Ready signal", "info",
      gameReadySignal ? "The game reported it is ready." : "No ready signal (optional for non-Bridge games).");
  }
  if (adCalls.length) add("ads", "Ad calls", "info", `Ad requests during the test: ${[...new Set(adCalls)].join(", ")}.`);

  const status = findings.some((f) => f.status === "fail") ? "fail" : findings.some((f) => f.status === "warn") ? "warn" : "pass";

  return {
    buildFolder, status, testedAt: new Date(), device: str(raw.device, 40) || "Desktop",
    loadTimeMs, readyTimeMs, avgFps, peakMemoryMb, jsErrors, resourceErrors, consoleErrors,
    bridgeDetected, gameReadySignal, adCalls, canvasCount, log, findings,
  };
}

/** Lists everything still blocking a submission; empty means it can be submitted. */
export function submitBlockers(sub: ISubmission): string[] {
  const missing: string[] = [];
  if (!sub.title?.trim()) missing.push("Title");
  if ((sub.description ?? "").trim().length < 20) missing.push("Description (at least 20 characters)");
  if (!sub.instructions?.trim()) missing.push("How to play");
  if (!sub.engine) missing.push("Game engine");
  if (!sub.category) missing.push("Category");
  if (!sub.thumbnail) missing.push("Thumbnail image");
  if (!sub.supportedDevices?.length) missing.push("Supported devices");
  if (!sub.languages?.length) missing.push("Game languages");
  if (!sub.build) missing.push("Game ZIP build");
  else if (sub.build.checkStatus === "fail") missing.push("Fix the failed build checks");
  if (sub.build && (!sub.qa || sub.qa.buildFolder !== sub.build.folder)) missing.push("Run the game test on the current build");
  else if (sub.qa?.status === "fail") missing.push("Fix the problems found by the game test");
  const unchecked = SELF_CHECK_ITEMS.filter((i) => !sub.selfCheck.includes(i.id));
  if (unchecked.length) missing.push(`Confirm all self-check items (${unchecked.length} left)`);
  return missing;
}

export function setStatus(sub: ISubmission, status: SubmissionStatus, by?: mongoose.Types.ObjectId, note?: string) {
  sub.status = status;
  sub.history.push({ status, by, note, at: new Date() });
}

export function addMessage(sub: ISubmission, user: IUser | null, text: string) {
  const role = !user ? "system" : user.role === "admin" ? "admin" : "developer";
  sub.messages.push({
    author: user?._id as mongoose.Types.ObjectId,
    authorName: user ? user.username : "Mythri Games",
    authorRole: role,
    text: text.slice(0, 4000),
    createdAt: new Date(),
  });
}

/** Deletes a build folder unless the live game is still using it. */
export async function discardBuild(sub: ISubmission, buildUrl: string | undefined) {
  if (!buildUrl) return;
  if (sub.game) {
    const game = await Game.findById(sub.game).select("embedUrl");
    if (game?.embedUrl === buildUrl) return;
  }
  await removeUploadedGame(buildUrl);
}

const slugify = (s: string) => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "game";

async function uniqueSlug(title: string, gameId?: mongoose.Types.ObjectId) {
  const base = slugify(title);
  for (let i = 1; ; i++) {
    const slug = i === 1 ? base : `${base}-${i}`;
    const clash = await Game.findOne({ slug }).select("_id");
    if (!clash || (gameId && clash._id.equals(gameId))) return slug;
  }
}

/** Creates the public Game from an approved submission, or updates the one it already published. */
export async function publishSubmission(sub: ISubmission, developer: IUser | null) {
  const fields = {
    title: sub.title,
    description: sub.description,
    thumbnail: sub.thumbnail,
    embedUrl: sub.build!.url,
    embedWidth: sub.embedWidth,
    embedHeight: sub.embedHeight,
    previewVideo: sub.previewVideo,
    instructions: sub.instructions,
    category: sub.category,
    tags: sub.tags,
    publisher: sub.publisher || developer?.studioName || developer?.username || "Mythri Games",
    mobileCompatibility: sub.supportedDevices.some((d) => d !== "Desktop") ? ["iOS", "Android"] : [],
    genders: sub.genders,
    ageGroups: sub.ageGroups,
    developer: sub.developer,
    submission: sub._id,
  };

  const existing = sub.game ? await Game.findById(sub.game) : null;
  if (existing) {
    const oldUrl = existing.embedUrl;
    Object.assign(existing, fields, { slug: existing.slug });
    await existing.save();
    if (oldUrl !== existing.embedUrl) await removeUploadedGame(oldUrl);
    return existing;
  }
  const game = await Game.create({ ...fields, slug: await uniqueSlug(sub.title) });
  sub.game = game._id as mongoose.Types.ObjectId;
  return game;
}
