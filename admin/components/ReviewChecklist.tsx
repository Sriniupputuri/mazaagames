"use client";

import { Icon } from "@iconify/react";
import type { Submission } from "@mazaa/shared/types";
import ReviewSteps from "@mazaa/shared/components/dev/ReviewSteps";
import { Btn } from "@mazaa/shared/components/dev/ui";
import {
  LOOKS_FINISHED, adsOnlyInPauses, buildCheck, hiddenTab, playedWithoutErrors, plural, smallScreens, suitsAges,
  type Answers, type Finding, type Tests,
} from "@mazaa/shared/lib/testFindings";

/* The moderator's review steps. Their own answer always wins over what was measured. */

const REVIEW_ITEMS = [
  { id: "loads", label: "Loads quickly and reaches gameplay without errors", inGame: true },
  { id: "controls", label: "Controls work and the goal is clear from “How to play”", inGame: true },
  { id: "mobile", label: "Works on phone/tablet sizes (if mobile is selected)", inGame: true },
  { id: "pause", label: "Pauses and mutes when the tab is hidden", inGame: true },
  { id: "ads", label: "Ads only at natural pauses; no third-party ads or trackers", inGame: true },
  { id: "content", label: "Content is appropriate for the selected age groups" },
  { id: "quality", label: "No debug UI, placeholders, broken text or dead links", inGame: true },
  { id: "metadata", label: "Title, description, thumbnail and category are accurate" },
];

export function reviewFindings(sub: Submission, tests: Tests): Record<string, Finding> {
  const missing = [
    !sub.title && "title", !sub.description && "description", !sub.thumbnail && "thumbnail", !sub.category && "category",
  ].filter(Boolean);
  const ads = adsOnlyInPauses(sub, tests);
  const external = buildCheck(sub, "external_resources");

  return {
    loads: playedWithoutErrors(tests),
    controls: sub.instructions
      ? { state: "todo", text: "Try every control the developer describes. Could a new player understand what to do?", quote: sub.instructions }
      : { state: "fail", text: "The developer didn't write “How to play”." },
    mobile: smallScreens(sub, tests),
    pause: hiddenTab(tests),
    ads: ads.state !== "fail" && external.state === "fail" ? external : ads,
    content: suitsAges(sub),
    quality: LOOKS_FINISHED,
    metadata: missing.length
      ? { state: "fail", text: `Missing: ${missing.join(", ")}.` }
      : { state: "todo", text: `Compare “${sub.title}” (${sub.category}) with the game. The text and picture are in Game details on this page.` },
  };
}

/** What to tell the developer: problems the moderator reported, and found ones they didn't allow */
export const problemsOf = (findings: Record<string, Finding>, answers: Answers) =>
  REVIEW_ITEMS.filter((i) => !(answers[i.id] ?? findings[i.id].state !== "fail"))
    .map((i) => ({ ...i, reason: findings[i.id].state === "fail" ? findings[i.id].text : "" }));

export default function ReviewChecklist({ findings, answers, onAnswer, onOpenTest, onApprove, onRequestChanges }: {
  findings: Record<string, Finding>;
  answers: Answers;
  onAnswer: (id: string, fine: boolean) => void;
  /** Shows the game test; leave out when it is open already or there is no build */
  onOpenTest?: () => void;
  /** Leave out when the submission isn't being reviewed */
  onApprove?: () => void;
  onRequestChanges?: () => void;
}) {
  return (
    <ReviewSteps
      title="Review steps" items={REVIEW_ITEMS} findings={findings} answers={answers} onAnswer={onAnswer}
      onOpenTest={onOpenTest} failLabel="Allow it"
      summary={<Summary problems={problemsOf(findings, answers)} onApprove={onApprove} onRequestChanges={onRequestChanges} />}
    />
  );
}

function Summary({ problems, onApprove, onRequestChanges }: {
  problems: ReturnType<typeof problemsOf>; onApprove?: () => void; onRequestChanges?: () => void;
}) {
  return (
    <div>
      <h3 className="text-base font-extrabold">
        {problems.length ? `${plural(problems.length, "problem")} to fix` : "Everything looks good"}
      </h3>
      {problems.length ? (
        <ul className="mt-2 space-y-1.5 text-sm" style={{ color: "var(--p-text-2)" }}>
          {problems.map((p) => (
            <li key={p.id} className="flex REVIEW_ITEMS-start gap-2">
              <Icon icon="lucide:x" width={15} className="mt-0.5 shrink-0" style={{ color: "var(--p-red)" }} aria-hidden /> {p.label}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-sm" style={{ color: "var(--p-text-3)" }}>All {REVIEW_ITEMS.length} steps are done. You can publish the game.</p>
      )}
      {problems.length
        ? onRequestChanges && <Btn onClick={onRequestChanges} className="w-full mt-4">Request changes</Btn>
        : onApprove && <Btn variant="success" onClick={onApprove} className="w-full mt-4">Approve & publish</Btn>}
    </div>
  );
}
