"use client";

import { useState } from "react";
import { Icon } from "@iconify/react";
import { answerOf, type Answers, type Finding } from "../../lib/testFindings";
import { Btn, Card } from "./ui";

/*
 * A checklist asked one question at a time beside the game test: the moderator's review steps and the
 * developer's self-check. What the test can prove answers itself (lib/testFindings.ts).
 */

export interface StepItem {
  id: string;
  label: string;
  /** Answered by playing: offers a button to the game test */
  inGame?: boolean;
}

const LOOK = {
  pass: { icon: "lucide:circle-check", color: "var(--p-green)" },
  fail: { icon: "lucide:triangle-alert", color: "var(--p-red)" },
  todo: { icon: "lucide:lightbulb", color: "var(--p-amber)" },
};

export default function ReviewSteps({ title, items, findings, answers, onAnswer, onOpenTest, summary, failLabel }: {
  title: string;
  items: readonly StepItem[];
  findings: Record<string, Finding>;
  answers: Answers;
  onAnswer: (id: string, fine: boolean) => void;
  /** Shows the game test; leave out when it is open already or there is no build */
  onOpenTest?: () => void;
  /** Shown when every question has an answer */
  summary: React.ReactNode;
  /** The "it is fine" button when a problem was found */
  failLabel: string;
}) {
  // A question the moderator went to; otherwise the first one without an answer
  const [chosen, setChosen] = useState<number | null>(null);
  const answer = items.map((i) => answerOf(findings[i.id], answers[i.id]));
  const open = answer.flatMap((a, i) => (a === undefined ? [i] : []));
  const step = chosen ?? open[0];
  const item = step === undefined ? undefined : items[step];
  const next = () => setChosen(open.find((i) => i > step!) ?? open.find((i) => i !== step) ?? null);

  return (
    <Card title={title} right={<span className="text-sm font-extrabold tabular-nums">{items.length - open.length}/{items.length}</span>}>
      <div className="flex -mx-0.5 mb-3">
        {items.map((it, i) => (
          <button
            key={it.id}
            type="button"
            onClick={() => setChosen(i)}
            aria-label={`Step ${i + 1}: ${it.label}, ${answer[i] === undefined ? "open" : answer[i] ? "fine" : "problem"}`}
            aria-current={i === step ? "step" : undefined}
            title={it.label}
            className="flex-1 px-0.5 py-2 cursor-pointer"
          >
            <span
              className="block h-1.5 rounded-full transition-colors"
              style={{
                background: answer[i] === undefined ? (i === step ? "#ff9800" : "var(--p-input-border)") : answer[i] ? "var(--p-green)" : "var(--p-red)",
                boxShadow: i === step ? "0 0 0 2px rgba(255,255,255,0.35)" : undefined,
              }}
            />
          </button>
        ))}
      </div>

      {item ? (
        <Question
          key={item.id}
          number={step! + 1}
          count={items.length}
          label={item.label}
          finding={findings[item.id]}
          answer={answer[step!]}
          auto={answers[item.id] === undefined && findings[item.id].state === "pass"}
          onAnswer={(fine) => { onAnswer(item.id, fine); setChosen(null); }}
          failLabel={failLabel}
          onSkip={next}
          onOpenTest={item.inGame ? onOpenTest : undefined}
        />
      ) : (
        <>
          {summary}
          <p className="mt-3 text-xs" style={{ color: "var(--p-text-3)" }}>Click a bar above to change an answer.</p>
        </>
      )}
    </Card>
  );
}

function Question({ number, count, label, finding, answer, auto, failLabel, onAnswer, onSkip, onOpenTest }: {
  number: number; count: number; label: string; finding: Finding; answer?: boolean; auto: boolean; failLabel: string;
  onAnswer: (fine: boolean) => void; onSkip: () => void; onOpenTest?: () => void;
}) {
  const look = LOOK[finding.state];
  return (
    <div className="transition duration-300 starting:opacity-0 starting:translate-x-3 motion-reduce:transition-none">
      <p className="text-xs font-bold" style={{ color: "var(--p-text-3)" }}>Step {number} of {count}</p>
      <h3 className="mt-1 text-base font-extrabold leading-snug">{label}</h3>
      <div className="flex items-start gap-2 mt-3 rounded-xl p-3 text-sm leading-relaxed" style={{ background: "var(--p-subtle-2)", color: "var(--p-text-2)" }}>
        <Icon icon={look.icon} width={17} className="mt-0.5 shrink-0" style={{ color: look.color }} aria-hidden />
        <div className="min-w-0 break-words">
          {finding.text}
          {finding.quote && (
            <p className="mt-2 pl-2 whitespace-pre-line max-h-32 overflow-y-auto modal-scroll" style={{ borderLeft: "2px solid var(--p-input-border)", color: "var(--p-text)" }}>{finding.quote}</p>
          )}
        </div>
      </div>
      {answer !== undefined && (
        <p className="mt-3 text-xs font-bold" style={{ color: answer ? "var(--p-green)" : "var(--p-red)" }}>
          {answer ? (auto ? "Checked automatically" : "Confirmed") : "You reported a problem"}
        </p>
      )}
      {onOpenTest && <Btn onClick={onOpenTest} className="w-full mt-3">Go to game test</Btn>}
      <div className="grid grid-cols-2 gap-2 mt-3">
        <Btn variant="success" onClick={() => onAnswer(true)}>{finding.state === "fail" ? failLabel : "Looks good"}</Btn>
        <Btn variant="danger" onClick={() => onAnswer(false)}>Problem</Btn>
      </div>
      <button type="button" onClick={onSkip} className="w-full mt-2 py-2 text-xs font-bold cursor-pointer hover:underline" style={{ color: "var(--p-text-3)" }}>
        {answer === undefined ? "Skip for now" : "Continue"}
      </button>
    </div>
  );
}
