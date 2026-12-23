"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@iconify/react";
import { api } from "@mazaa/shared/lib/api";
import type { DeveloperOptions, Submission } from "@mazaa/shared/types";
import ReviewSteps from "@mazaa/shared/components/dev/ReviewSteps";
import { Btn } from "@mazaa/shared/components/dev/ui";
import {
  LOOKS_FINISHED, adsOnlyInPauses, answerOf, buildCheck, hiddenTab, loadTime, playedWithoutErrors, plural, smallScreens, suitsAges,
  type Answers, type Finding, type Tests,
} from "@mazaa/shared/lib/testFindings";

/*
 * The developer's self-check, one question at a time beside the game test. The points are the server's
 * SELF_CHECK_ITEMS; confirmed ones are saved in submission.selfCheck, which submitting needs.
 */

function selfCheckFindings(sub: Submission, tests: Tests): Record<string, Finding> {
  const errors = playedWithoutErrors(tests, false);
  const consoleErrors = Object.values(tests).reduce((n, t) => n + t.consoleErrors, 0);
  const small = smallScreens(sub, tests);
  const debug = buildCheck(sub, "debug_files");
  return {
    loads_fast: loadTime(tests),
    no_errors: errors.state !== "fail" && consoleErrors
      ? { state: "fail", text: `${plural(consoleErrors, "console error")}. See the live log.` }
      : errors,
    controls: small.state === "todo" ? small : {
      state: "todo",
      text: `${small.state === "fail" ? `${small.text} ` : ""}Did every control from your “How to play” work on each size? Try touch on a real phone too.`,
      quote: sub.instructions,
    },
    pause_audio: hiddenTab(tests),
    no_external: buildCheck(sub, "external_resources"),
    ads_placement: adsOnlyInPauses(sub, tests),
    no_debug: sub.build?.checks.some((c) => c.id === "debug_files") && debug.state === "fail" ? debug : LOOKS_FINISHED,
    content: suitsAges(sub),
    rights: { state: "todo", text: "Confirm only if you made the game or have permission for all of it, including its music, pictures and characters." },
  };
}

const IN_GAME = ["loads_fast", "no_errors", "controls", "pause_audio", "ads_placement", "no_debug"];
const LOOK_YOURSELF: Finding = { state: "todo", text: "Check this in your game." };
/** Measured in a test run: a problem now counts more than an answer saved earlier */
const MEASURED = ["loads_fast", "no_errors"];

export default function SelfCheckSteps({ sub, options, tests, answers, onAnswer, onSaved, onSubmitStep }: {
  sub: Submission;
  options: DeveloperOptions;
  tests: Tests;
  answers: Answers;
  onAnswer: (id: string, fine: boolean) => void;
  onSaved: (s: Submission) => void;
  onSubmitStep: () => void;
}) {
  const [error, setError] = useState("");
  const items = useMemo(() => options.selfCheck.map((i) => ({ ...i, inGame: IN_GAME.includes(i.id) })), [options.selfCheck]);
  const known = selfCheckFindings(sub, tests);
  const findings = Object.fromEntries(items.map((i) => [i.id, known[i.id] ?? LOOK_YOURSELF]));

  // Points confirmed before count as answered, unless this test found a problem
  const all: Answers = { ...answers };
  for (const { id } of items) {
    if (all[id] === undefined && sub.selfCheck.includes(id) && !(MEASURED.includes(id) && findings[id].state === "fail")) all[id] = true;
  }
  const confirmed = items.filter((i) => answerOf(findings[i.id], all[i.id])).map((i) => i.id);

  // Saves what changed. Saving makes a live or reviewed game a draft again, so there only an answer
  // by hand does it, and never while the game is live.
  const wanted = confirmed.join();
  const current = items.filter((i) => sub.selfCheck.includes(i.id)).map((i) => i.id).join();
  const byHand = Object.keys(answers).length > 0;
  const maySave = sub.status === "draft" || (byHand && (sub.status === "changes_requested" || sub.status === "rejected"));
  const saving = useRef(false);
  const failed = useRef("");
  useEffect(() => {
    if (!maySave || wanted === current || saving.current || failed.current === wanted) return;
    saving.current = true;
    api.updateSubmission(sub._id, { selfCheck: wanted ? wanted.split(",") : [] })
      .then((s) => { saving.current = false; failed.current = ""; setError(""); onSaved(s); })
      .catch((e) => { saving.current = false; failed.current = wanted; setError(e instanceof Error ? e.message : "Your answers could not be saved"); });
  });

  const problems = items.filter((i) => answerOf(findings[i.id], all[i.id]) === false);
  const testSaved = !!sub.qa && sub.qa.buildFolder === sub.build?.folder;

  return (
    <div>
      <ReviewSteps
        title="Self-check" items={items} findings={findings} answers={all} onAnswer={onAnswer} failLabel="It's fine"
        summary={problems.length ? (
          <>
            <h3 className="text-base font-extrabold">{plural(problems.length, "problem")} to fix</h3>
            <ul className="mt-2 space-y-1.5 text-sm" style={{ color: "var(--p-text-2)" }}>
              {problems.map((p) => (
                <li key={p.id} className="flex items-start gap-2">
                  <Icon icon="lucide:x" width={15} className="mt-0.5 shrink-0" style={{ color: "var(--p-red)" }} aria-hidden /> {p.label}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm" style={{ color: "var(--p-text-3)" }}>Fix them in your game and upload a new build. Moderators check the same things.</p>
          </>
        ) : (
          <>
            <h3 className="text-base font-extrabold">Everything looks good</h3>
            {testSaved ? (
              sub.status !== "approved" && <Btn onClick={onSubmitStep} className="w-full mt-4">Next: submit</Btn>
            ) : (
              <p className="mt-1 text-sm" style={{ color: "var(--p-text-3)" }}>One thing left: press “Finish &amp; save results” under the game.</p>
            )}
          </>
        )}
      />
      {error && <p role="alert" className="mt-2 text-sm" style={{ color: "var(--p-red)" }}>{error}</p>}
    </div>
  );
}
