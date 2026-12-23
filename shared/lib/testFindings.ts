import { useCallback, useState } from "react";
import type { Submission } from "../types";
import type { TestProgress } from "../components/dev/QaTool";

/* What the game test and the build checks say about a game, for the steps in components/dev/ReviewSteps.tsx */

/** The latest test run on each device size */
export type Tests = Record<string, TestProgress>;
/** By hand. true: fine, false: a problem */
export type Answers = Partial<Record<string, boolean>>;

export interface Finding {
  /** pass: proven, answers itself. fail: a problem was found. todo: a person has to look. */
  state: "pass" | "fail" | "todo";
  text: string;
  /** The developer's own text, to compare the game with */
  quote?: string;
}

/** true: fine. false: a problem. undefined: not answered yet. */
export const answerOf = (finding: Finding, answer?: boolean) => answer ?? (finding.state === "pass" ? true : undefined);

const NOTHING: { folder?: string; tests: Tests; answers: Answers } = { tests: {}, answers: {} };

/** Test runs and answers of the build that is open; a new build starts empty. */
export function useReview(folder: string | undefined) {
  const [saved, setSaved] = useState(NOTHING);
  const change = useCallback((part: (now: typeof NOTHING) => Partial<typeof NOTHING>) =>
    setSaved((s) => { const now = s.folder === folder ? s : { ...NOTHING, folder }; return { ...now, ...part(now) }; }), [folder]);
  const onProgress = useCallback((t: TestProgress) => change((now) => ({ tests: { ...now.tests, [t.device]: t } })), [change]);
  const onAnswer = useCallback((id: string, fine: boolean) => change((now) => ({ answers: { ...now.answers, [id]: fine } })), [change]);
  const { tests, answers } = saved.folder === folder ? saved : NOTHING;
  return { tests, answers, onProgress, onAnswer };
}

const PLAY_MS = 20_000;
const SIZE_MS = 10_000;
const ADS_MS = 60_000;
const MAX_LOAD_MS = 10_000;

const secs = (ms: number) => Math.floor(ms / 1000);
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

const checkOf = (sub: Submission, id: string) => sub.build?.checks.find((c) => c.id === id);
const played = (t: TestProgress, ms: number) => t.loadTimeMs !== undefined && t.touched && t.playedMs >= ms;
const slow = (t: TestProgress) =>
  (t.loadTimeMs ?? 0) > MAX_LOAD_MS ? `Took ${secs(t.loadTimeMs!)}s to load on ${t.deviceLabel}. It should be under 10s.` : "";
const broken = (t: TestProgress) =>
  t.jsErrors ? `${plural(t.jsErrors, "error")} on ${t.deviceLabel}. See the live log.`
  : t.resourceErrors ? `${plural(t.resourceErrors, "file")} failed to load on ${t.deviceLabel}. See the live log.`
  : "";
const problem = (t: TestProgress) => broken(t) || slow(t);

export function loadTime(tests: Tests): Finding {
  const runs = Object.values(tests);
  const bad = runs.map(slow).find(Boolean);
  if (bad) return { state: "fail", text: bad };
  const good = runs.find((t) => t.loadTimeMs !== undefined);
  if (good) return { state: "pass", text: `Loaded in ${(good.loadTimeMs! / 1000).toFixed(1)}s.` };
  return { state: "todo", text: runs.length ? "Loading…" : "Press Start test. The load time is measured for you." };
}

/** Played for a while without errors; slow loading counts as a problem too unless it's asked separately */
export function playedWithoutErrors(tests: Tests, loadTimeToo = true): Finding {
  const runs = Object.values(tests);
  const bad = runs.map(loadTimeToo ? problem : broken).find(Boolean);
  if (bad) return { state: "fail", text: bad };
  const good = runs.find((t) => played(t, PLAY_MS));
  if (good) return { state: "pass", text: `Loaded in ${(good.loadTimeMs! / 1000).toFixed(1)}s and played for ${secs(PLAY_MS)}s without errors.` };
  const now = runs.find((t) => t.loadTimeMs !== undefined);
  if (now) return { state: "todo", text: now.touched ? `Keep playing: ${Math.min(secs(now.playedMs), secs(PLAY_MS))} of ${secs(PLAY_MS)} seconds.` : "The game has loaded. Click inside it and start a round." };
  return { state: "todo", text: `Start the game test and play for ${secs(PLAY_MS)} seconds. It passes by itself if there are no errors.` };
}

/** The game on the phone and tablet sizes the developer selected */
export function smallScreens(sub: Submission, tests: Tests): Finding {
  const sizes = [
    { on: sub.supportedDevices.includes("Mobile"), ids: ["phone", "phone-l"], name: "Phone portrait or Phone landscape" },
    { on: sub.supportedDevices.includes("Tablet"), ids: ["tablet"], name: "Tablet" },
  ].filter((s) => s.on);
  if (!sizes.length) return { state: "pass", text: "Not needed: only desktop is selected." };
  const bad = sizes.flatMap((s) => s.ids.flatMap((id) => tests[id] ?? [])).map(problem).find(Boolean);
  if (bad) return { state: "fail", text: bad };
  const left = sizes.filter((s) => !s.ids.some((id) => tests[id] && played(tests[id], SIZE_MS)));
  if (!left.length) return { state: "pass", text: "Played on every size it needs without errors. Press Problem if something was cut off or too small." };
  return { state: "todo", text: `In the game test press Stop, choose ${left.map((s) => s.name).join(", then ")}, press Run again and play for ${secs(SIZE_MS)} seconds.` };
}

export const hiddenTab = (tests: Tests): Finding =>
  Object.values(tests).some((t) => t.hiddenTried)
    ? { state: "todo", text: "You simulated a hidden tab. Did the game stop and go silent?" }
    : { state: "todo", text: "While music is playing, press “Simulate tab hidden” under the game. It should stop and go silent, then continue with “Show tab again”." };

export function buildCheck(sub: Submission, id: string): Finding {
  const c = checkOf(sub, id);
  if (!c) return { state: "todo", text: "Not checked for this build. Look for it yourself." };
  return { state: c.status === "pass" ? "pass" : "fail", text: c.message };
}

export function adsOnlyInPauses(sub: Submission, tests: Tests): Finding {
  const runs = Object.values(tests);
  const trackers = checkOf(sub, "third_party");
  if (trackers && trackers.status !== "pass") return { state: "fail", text: trackers.message };
  const calls = runs.reduce((n, t) => n + t.adCalls, 0);
  if (calls) return { state: "todo", text: `The game asked for ${plural(calls, "ad")}. Did they come only between rounds, never during play?` };
  // Ads of an SDK other than Playgama Bridge can't be seen by the test
  const otherSdk = /SDK/.test(checkOf(sub, "external_resources")?.message ?? "") && !runs.some((t) => t.bridge);
  if (otherSdk || sub.features.includes("Ads")) return { state: "todo", text: "This game can show ads. Finish or lose a round and check that ads come only between rounds." };
  const total = runs.reduce((n, t) => n + (t.touched ? t.playedMs : 0), 0);
  if (trackers && total >= ADS_MS) return { state: "pass", text: `No trackers in the files, and no ads in ${secs(ADS_MS)}s of play.` };
  return { state: "todo", text: `${trackers ? "No trackers were found in the files. " : ""}Play for ${secs(ADS_MS)} seconds in total to check for ads (${Math.min(secs(total), secs(ADS_MS))} of ${secs(ADS_MS)}).` };
}

export const suitsAges = (sub: Submission): Finding => ({
  state: "todo",
  text: `Selected ages: ${sub.ageGroups.map((a) => a.replace(/([a-z])([A-Z])/g, "$1 $2")).join(", ") || "none"}. Look for blood, scary or adult pictures, gambling and bad words.`,
});

export const LOOKS_FINISHED: Finding = {
  state: "todo", text: "Open every menu and finish a round. Look for test buttons, empty pictures, cut-off text and links that do nothing.",
};
