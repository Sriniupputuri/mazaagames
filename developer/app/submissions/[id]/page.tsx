"use client";

import { useEffect, useRef, useState } from "react";
import { siteUrl } from "@mazaa/shared/lib/urls";
import Link from "next/link";
import { ArrowRightIcon, ExternalLinkIcon } from "@mazaa/shared/components/icons";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { Icon } from "@iconify/react";
import { api } from "@mazaa/shared/lib/api";
import { DeveloperOptions, Submission } from "@mazaa/shared/types";
import { CATEGORY_METAS } from "@mazaa/shared/data/categoryContent";
import { GENDER_OPTIONS, AGE_GROUP_OPTIONS } from "@mazaa/shared/data/gameMeta";
import GameStats from "@/components/stats/GameStats";
import ConfirmDialog from "@mazaa/shared/components/ConfirmDialog";
import QaTool from "@mazaa/shared/components/dev/QaTool";
import { useReview } from "@mazaa/shared/lib/testFindings";
import SelfCheckSteps from "@/components/SelfCheckSteps";
import ThemedSelect from "@mazaa/shared/components/ThemedSelect";
import {
  Btn, Card, CheckList, CheckSummaryBadge, Chips, Field, MessageThread, Spinner, STATUS_META,
  Timeline, formatBytes, formatDate, inputCls, inputStyle,
} from "@mazaa/shared/components/dev/ui";

const CATEGORIES = CATEGORY_METAS.map((c) => c.category);
const LANGUAGES = [
  "English", "Hindi", "Telugu", "Tamil", "Kannada", "Malayalam", "Bengali", "Marathi", "Spanish", "Portuguese",
  "French", "German", "Italian", "Russian", "Turkish", "Arabic", "Indonesian", "Japanese", "Korean", "Chinese", "No text",
];
const EDITABLE = ["draft", "changes_requested", "rejected", "approved"];

type Step = "details" | "build" | "test" | "submit";
type View = "overview" | Step | "messages" | "history";

function timeAgo(d?: string) {
  if (!d) return "—";
  const sec = Math.max(0, (Date.now() - new Date(d).getTime()) / 1000);
  const steps: [number, string][] = [[60, "s"], [60, "m"], [24, "h"], [30, "d"], [12, "mo"]];
  let v = sec;
  for (const [n, unit] of steps) {
    if (v < n) return unit === "s" ? "just now" : `${Math.floor(v)}${unit} ago`;
    v /= n;
  }
  return `${Math.floor(v)}y ago`;
}

export default function SubmissionEditor() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [sub, setSub] = useState<Submission | null>(null);
  const [options, setOptions] = useState<DeveloperOptions | null>(null);
  const [view, setView] = useState<View>("overview");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [deleting, setDeleting] = useState<"no" | "ask" | "busy">("no");
  const { tests, answers, onProgress, onAnswer } = useReview(sub?.build?.folder);

  useEffect(() => {
    Promise.all([api.getSubmission(id), api.developerOptions()])
      .then(([s, o]) => {
        setSub(s);
        setOptions(o);
        // A brand-new game goes straight to the details form; everything else opens on the overview.
        if (s.status === "draft" && !s.build && !s.description) setView("details");
      })
      .catch((e) => setError(e.message));
  }, [id]);

  const open = (v: View) => {
    setView(v);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (error && !sub) return <p className="text-sm" style={{ color: "var(--p-red)" }}>{error}</p>;
  if (!sub || !options) return <Spinner />;

  const editable = EDITABLE.includes(sub.status);
  const game = typeof sub.game === "object" ? sub.game : null;
  const tested = !!sub.qa && !!sub.build && sub.qa.buildFolder === sub.build.folder;
  const meta = STATUS_META[sub.status];
  const messageCount = sub.messages.filter((m) => m.authorRole !== "system").length;

  const steps: { id: Step; label: string; icon: string; done: boolean; hint: string }[] = [
    { id: "details", label: "Details", icon: "lucide:file-text", hint: "Title, description, category, thumbnail",
      done: !!(sub.title && sub.description.length >= 20 && sub.instructions && sub.engine && sub.category && sub.thumbnail) },
    { id: "build", label: "Build", icon: "lucide:package", hint: "Upload the game ZIP",
      done: !!sub.build && sub.build.checkStatus !== "fail" },
    { id: "test", label: "Test", icon: "lucide:monitor-smartphone", hint: "Play it in the QA tool",
      done: tested && sub.qa!.status !== "fail" },
    { id: "submit", label: "Submit", icon: "lucide:send", hint: "Self-check and send for review",
      done: !["draft", "changes_requested", "rejected"].includes(sub.status) },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  const nextStep = steps.find((s) => !s.done);

  const withdraw = async () => {
    try { setSub(await api.withdrawSubmission(sub._id)); } catch (e) { setError(e instanceof Error ? e.message : "Failed"); }
  };

  const remove = async () => {
    setDeleting("busy");
    try {
      await api.deleteSubmission(sub._id);
      router.push("/");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete");
      setDeleting("no");
    }
  };

  const copyLink = async () => {
    if (!game) return;
    await navigator.clipboard.writeText(siteUrl(`/games/${game.slug}`));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const nav: { id: View; label: string; icon: string; badge?: number | string; done?: boolean }[] = [
    { id: "overview", label: "Overview", icon: "lucide:layout-dashboard" },
    ...steps.map((s) => ({ id: s.id as View, label: s.label, icon: s.icon, done: s.done })),
    { id: "messages", label: "Messages", icon: "lucide:message-square", badge: messageCount || undefined },
    { id: "history", label: "History", icon: "lucide:history" },
  ];

  const primary = game
    ? { label: "Update game", onClick: () => open("details") }
    : nextStep && editable
      ? { label: sub.status === "changes_requested" ? "Fix and resubmit" : "Continue setup", onClick: () => open(nextStep.id) }
      : null;

  return (
    <div className="lg:grid lg:grid-cols-[190px_1fr] lg:gap-10">
      <ConfirmDialog
        isOpen={deleting !== "no"}
        title={`Delete "${sub.title}"?`}
        message="Its details, uploaded build and messages are deleted too. This can't be undone."
        confirmLabel="Delete game"
        cancelLabel="Keep it"
        loading={deleting === "busy"}
        onConfirm={remove}
        onCancel={() => setDeleting("no")}
      />

      {/* Side menu: a sticky column on desktop, scrolling pills on smaller screens */}
      <aside className="mb-6 lg:mb-0">
        <nav className="swipe-menu dev-mono flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible lg:sticky lg:top-24 -mx-4 pl-4 pr-10 lg:mx-0 lg:px-0 pb-1 text-[13px]">
          {nav.map((n, i) => {
            const active = view === n.id;
            return (
              <div key={n.id} className="contents">
                {(i === 1 || n.id === "messages") && <div className="hidden lg:block h-px my-2 mx-3" style={{ background: "var(--p-card-border)" }} />}
                <button
                  onClick={() => open(n.id)}
                  className="shrink-0 flex items-center gap-2.5 h-10 px-4 rounded-full cursor-pointer transition-colors text-left"
                  style={active ? { background: "var(--p-text)", color: "#0b0418", fontWeight: 700 } : { color: "var(--p-text-3)" }}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon icon={n.done ? "lucide:circle-check" : n.icon} width={16}
                    style={n.done && !active ? { color: "var(--p-green)" } : undefined} />
                  <span className="whitespace-nowrap">{n.label}</span>
                  {n.badge && (
                    <span className="ml-auto text-[11px] min-w-5 h-5 px-1.5 rounded-full flex items-center justify-center"
                      style={{ background: active ? "rgba(0,0,0,0.12)" : "var(--p-subtle-2)" }}>{n.badge}</span>
                  )}
                </button>
              </div>
            );
          })}
        </nav>
      </aside>

      <div className="min-w-0 space-y-8">
        {/* Header */}
        <header className="flex items-start gap-6">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-3">
              <Link href="/" aria-label="Back to My Games"
                className="w-11 h-11 shrink-0 rounded-full flex items-center justify-center transition-colors hover:bg-white/10"
                style={{ border: "1px solid var(--p-input-border)" }}>
                <Icon icon="lucide:chevron-left" width={20} />
              </Link>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight break-words min-w-0">{sub.title}</h1>
            </div>
            <div className="flex items-center gap-3 mt-4 flex-wrap">
              <span className="dev-mono inline-flex items-center gap-1.5 text-[12px] px-2.5 py-1 rounded-md"
                style={{ color: meta.color, border: `1px solid color-mix(in srgb, ${meta.color} 45%, transparent)` }}>
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: meta.color }} />{meta.label}
              </span>
              <span className="dev-mono text-[12px]" style={{ color: "var(--p-text-4)" }}>Updated {timeAgo(sub.updatedAt)}</span>
            </div>
            <div className="flex items-center gap-2 mt-5 flex-wrap">
              {primary && (
                <button onClick={primary.onClick}
                  className="h-12 px-6 rounded-full font-bold cursor-pointer inline-flex items-center gap-2"
                  style={{ background: "var(--dev-accent)", color: "#1a0a00" }}>
                  {primary.label} <Icon icon="lucide:arrow-right" width={18} />
                </button>
              )}
              {game && (
                <a href={siteUrl(`/games/${game.slug}`)} target="_blank" rel="noopener noreferrer"
                  className="h-12 px-5 rounded-full font-bold inline-flex items-center gap-2 transition-colors hover:bg-white/10"
                  style={{ background: "var(--p-subtle-2)" }}>
                  <Icon icon="lucide:play" width={16} /> Play live
                </a>
              )}
              {sub.status === "submitted" && (
                <button onClick={withdraw} className="h-12 px-5 rounded-full font-bold cursor-pointer hover:bg-white/10" style={{ background: "var(--p-subtle-2)" }}>
                  Withdraw to edit
                </button>
              )}
              {!game && editable && (
                <button onClick={() => setDeleting("ask")} aria-label="Delete game" title="Delete game"
                  className="w-12 h-12 rounded-full flex items-center justify-center cursor-pointer transition-colors hover:bg-red-500/15"
                  style={{ color: "var(--p-red)", border: "1px solid rgba(248,113,113,0.3)" }}>
                  <Icon icon="lucide:trash-2" width={18} />
                </button>
              )}
            </div>
          </div>
          <div className="hidden sm:block w-48 lg:w-60 aspect-video rounded-3xl overflow-hidden relative shrink-0"
            style={{ background: "var(--p-subtle-2)", border: "1px solid var(--p-card-border)" }}>
            {sub.thumbnail ? (
              <Image src={sub.thumbnail} alt={`${sub.title} thumbnail`} fill unoptimized className="object-cover" />
            ) : (
              <button onClick={() => open("details")} className="absolute inset-0 flex flex-col items-center justify-center gap-1 cursor-pointer text-[12px]" style={{ color: "var(--p-faint)" }}>
                <Icon icon="lucide:image-plus" width={26} /> Add thumbnail
              </button>
            )}
          </div>
        </header>

        {error && <Notice color="var(--p-red)">{error}</Notice>}

        {view === "overview" && (
          <Overview
            sub={sub} game={game} steps={steps} doneCount={doneCount} nextStep={nextStep} editable={editable}
            messageCount={messageCount} copied={copied} onCopy={copyLink} onOpen={open}
          />
        )}

        {(view === "details" || view === "build" || view === "test" || view === "submit") && (
          <div className="space-y-4">
            {sub.status === "approved" && (
              <Notice color="var(--p-green)">
                Your game is live. Any change you make here creates an update that goes through moderation again. The live version stays as it is until the update is approved.
              </Notice>
            )}
            {(sub.status === "submitted" || sub.status === "in_review") && (
              <Notice color="var(--p-blue)">
                This game is with the moderators, so editing is locked. {sub.status === "submitted" ? "Withdraw it if you need to change something." : "You can still reply in the messages."}
              </Notice>
            )}
            {view === "details" && <DetailsTab sub={sub} options={options} editable={editable} onSaved={(s) => { setSub(s); open("build"); }} />}
            {view === "build" && <BuildTab sub={sub} editable={editable} onChange={setSub} onNext={() => open("test")} />}
            {view === "test" && (
              sub.build ? (
                // data-wide: PortalShell makes the page wider, for the game and the steps side by side
                <div data-wide className={editable ? "grid gap-4 items-start xl:grid-cols-[minmax(0,1fr)_320px]" : undefined}>
                  <QaTool
                    submission={sub}
                    onSave={editable ? async (run) => { setSub(await api.saveQaRun(sub._id, run)); } : undefined}
                    onProgress={onProgress}
                  />
                  {editable && (
                    <SelfCheckSteps
                      sub={sub} options={options} tests={tests} answers={answers}
                      onAnswer={onAnswer} onSaved={setSub} onSubmitStep={() => open("submit")}
                    />
                  )}
                </div>
              ) : (
                <Card><p className="text-sm" style={{ color: "var(--p-text-3)" }}>Upload a build first.</p></Card>
              )
            )}
            {view === "submit" && <SubmitTab sub={sub} options={options} editable={editable} onChange={setSub} onAnswer={onAnswer} onTest={() => open("test")} />}
          </div>
        )}

        {view === "messages" && (
          <Card title="Messages with moderators">
            <MessageThread
              messages={sub.messages}
              onSend={async (text) => setSub(await api.sendDeveloperMessage(sub._id, text))}
              placeholder="Ask a question or explain a fix…"
            />
          </Card>
        )}

        {view === "history" && (
          <Card title="History">
            <Timeline history={sub.history} />
          </Card>
        )}
      </div>
    </div>
  );
}

type StepInfo = { id: Step; label: string; icon: string; done: boolean; hint: string };

function Overview({
  sub, game, steps, doneCount, nextStep, editable, messageCount, copied, onCopy, onOpen,
}: {
  sub: Submission;
  game: { _id: string; slug: string; plays?: number } | null;
  steps: StepInfo[];
  doneCount: number;
  nextStep?: StepInfo;
  editable: boolean;
  messageCount: number;
  copied: boolean;
  onCopy: () => void;
  onOpen: (v: View) => void;
}) {
  const meta = STATUS_META[sub.status];

  // One banner, chosen by what the developer should do next
  const banner =
    sub.status === "changes_requested" || sub.status === "rejected"
      ? { icon: "lucide:message-square-warning", color: "var(--p-amber)", title: sub.status === "rejected" ? "Your game was not accepted" : "A moderator asked for changes",
          body: "Read the messages, fix the issues and submit again.", action: "Open messages", onClick: () => onOpen("messages") }
      : sub.status === "submitted" || sub.status === "in_review"
        ? { icon: "lucide:hourglass", color: "var(--p-blue)", title: sub.status === "in_review" ? "A moderator is testing your game" : "Waiting in the moderation queue",
            body: "You'll get a message here when there's a decision.", action: "Messages", onClick: () => onOpen("messages") }
        : game
          ? { icon: "lucide:zap", color: "var(--dev-accent)", title: "Bring more players to your game",
              body: "Share your game's link with your community and on social media.", action: copied ? "Link copied" : "Copy link", onClick: onCopy }
          : nextStep && editable
            ? { icon: "lucide:rocket", color: "var(--dev-accent)", title: `${doneCount} of 4 steps done`,
                body: `Next: ${nextStep.label.toLowerCase()} · ${nextStep.hint.toLowerCase()}.`, action: "Continue", onClick: () => onOpen(nextStep.id) }
            : null;

  return (
    <div className="space-y-10">
      {banner && (
        <div className="flex items-center gap-4 rounded-2xl p-4 sm:px-6 sm:py-5"
          style={{ background: `color-mix(in srgb, ${banner.color} 8%, transparent)`, border: `1px solid color-mix(in srgb, ${banner.color} 30%, transparent)` }}>
          <Icon icon={banner.icon} width={30} className="shrink-0" style={{ color: banner.color }} />
          <div className="min-w-0 flex-1">
            <p className="font-bold">{banner.title}</p>
            <p className="dev-mono text-[12px] mt-0.5" style={{ color: "var(--p-text-3)" }}>{banner.body}</p>
          </div>
          <button onClick={banner.onClick}
            className="shrink-0 h-10 px-4 rounded-full text-sm font-bold cursor-pointer transition-colors hover:bg-white/15"
            style={{ background: "var(--p-subtle-2)" }}>
            {banner.action}
          </button>
        </div>
      )}

      {game && <GameStats submissionId={sub._id} />}

      {/* Where the game is published */}
      <section>
        <h2 className="text-2xl font-extrabold tracking-tight">Platforms</h2>
        <div className="mt-5">
          <div className="dev-mono hidden md:grid grid-cols-[1fr_90px_150px_150px_auto] gap-4 px-1 pb-3 text-[11px] uppercase tracking-wider"
            style={{ color: "var(--p-faint)", borderBottom: "1px solid var(--p-card-border)" }}>
            <span>Platform</span><span className="text-right">Plays</span><span>Checks</span><span>Status</span><span />
          </div>
          <div className="grid grid-cols-[1fr_auto] md:grid-cols-[1fr_90px_150px_150px_auto] gap-4 items-center px-1 py-4"
            style={{ borderBottom: "1px solid var(--p-card-border)" }}>
            <div className="flex items-center gap-3 min-w-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/mazaa-games-logo.svg" alt="" className="w-9 h-9 shrink-0" />
              <div className="min-w-0">
                <p className="font-bold">Mazaa Games</p>
                <p className="dev-mono text-[12px]" style={{ color: "var(--p-text-4)" }}>
                  {game ? `Live · updated ${timeAgo(sub.updatedAt)}` : "Not published yet"}
                </p>
              </div>
            </div>
            <p className="hidden md:block text-right font-bold tabular-nums">
              {game ? (game.plays ?? 0).toLocaleString() : <span style={{ color: "var(--p-text-4)" }}>—</span>}
            </p>
            <div className="hidden md:flex gap-3">
              <CheckSummaryBadge status={sub.build?.checkStatus} label="Build" />
              <CheckSummaryBadge status={sub.qa?.status} label="Test" />
            </div>
            <span className="dev-mono hidden md:inline-flex items-center gap-1.5 text-[12px] w-fit px-2.5 py-1 rounded-md whitespace-nowrap"
              style={{ color: meta.color, border: `1px solid color-mix(in srgb, ${meta.color} 45%, transparent)` }}>
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: meta.color }} />{meta.label}
            </span>
            <div className="flex items-center gap-2 justify-end">
              <button onClick={() => onOpen("messages")} title="Messages"
                className="h-10 px-3.5 rounded-full inline-flex items-center gap-1.5 text-sm font-bold cursor-pointer transition-colors hover:bg-white/15"
                style={{ background: "var(--p-subtle-2)" }}>
                <Icon icon="lucide:message-circle" width={17} /> {messageCount}
              </button>
              {game && (
                <a href={siteUrl(`/games/${game.slug}`)} target="_blank" rel="noopener noreferrer" aria-label="Open live game"
                  className="w-10 h-10 rounded-full flex items-center justify-center transition-colors hover:bg-white/15"
                  style={{ background: "var(--p-subtle-2)" }}>
                  <Icon icon="lucide:arrow-up-right" width={18} />
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Setup steps */}
      <section>
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-2xl font-extrabold tracking-tight">Setup</h2>
          <span className="dev-mono text-[12px]" style={{ color: "var(--p-text-3)" }}>{doneCount}/4 done</span>
        </div>
        <div className="h-1 rounded-full mt-4 overflow-hidden" style={{ background: "var(--p-subtle-2)" }}>
          <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${(doneCount / 4) * 100}%`, background: "var(--dev-accent)" }} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 mt-5">
          {steps.map((s, i) => {
            const isNext = nextStep?.id === s.id;
            return (
              <button key={s.id} onClick={() => onOpen(s.id)}
                className="text-left rounded-2xl p-5 cursor-pointer transition-colors hover:bg-white/[0.06]"
                style={{ background: "var(--p-card)", border: `1px solid ${isNext ? "rgba(255,152,0,0.5)" : "var(--p-card-border)"}` }}>
                <div className="flex items-center justify-between">
                  <span className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={s.done ? { background: "rgba(74,222,128,0.12)", color: "var(--p-green)" } : { background: "rgba(255,152,0,0.12)", color: "var(--dev-accent)" }}>
                    <Icon icon={s.done ? "lucide:check" : s.icon} width={20} />
                  </span>
                  <span className="dev-mono text-[11px]" style={{ color: "var(--p-faint)" }}>0{i + 1}</span>
                </div>
                <p className="font-bold mt-4">{s.label}</p>
                <p className="text-[13px] mt-1" style={{ color: "var(--p-text-3)" }}>{s.done ? "Done" : isNext ? `Next: ${s.hint}` : s.hint}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Latest activity */}
      {sub.history.length > 0 && (
        <section>
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-2xl font-extrabold tracking-tight">Recent activity</h2>
            <button onClick={() => onOpen("history")} className="dev-mono text-[12px] cursor-pointer hover:underline" style={{ color: "var(--dev-accent)" }}>
              Full history
            </button>
          </div>
          <div className="mt-5 rounded-2xl p-5" style={{ background: "var(--p-card)", border: "1px solid var(--p-card-border)" }}>
            <Timeline history={sub.history.slice(-4)} />
          </div>
        </section>
      )}
    </div>
  );
}

function Notice({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl px-4 py-3 text-sm" style={{ background: `color-mix(in srgb, ${color} 8%, transparent)`, border: `1px solid color-mix(in srgb, ${color} 35%, transparent)`, color }}>
      {children}
    </div>
  );
}

// ── Step 1: details ─────────────────────────────────────────────────────

function DetailsTab({
  sub, options, editable, onSaved,
}: { sub: Submission; options: DeveloperOptions; editable: boolean; onSaved: (s: Submission) => void }) {
  const [f, setF] = useState({
    title: sub.title,
    description: sub.description,
    instructions: sub.instructions,
    engine: sub.engine,
    category: sub.category,
    tags: sub.tags.join(", "),
    thumbnail: sub.thumbnail,
    previewVideo: sub.previewVideo ?? "",
    supportedDevices: sub.supportedDevices,
    languages: sub.languages,
    orientation: sub.orientation,
    features: sub.features,
    embedWidth: sub.embedWidth ? String(sub.embedWidth) : "",
    embedHeight: sub.embedHeight ? String(sub.embedHeight) : "",
    genders: sub.genders,
    ageGroups: sub.ageGroups,
    publisher: sub.publisher,
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const imgRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const toggle = (k: "supportedDevices" | "languages" | "features" | "genders" | "ageGroups", v: string) =>
    setF((x) => ({ ...x, [k]: x[k].includes(v) ? x[k].filter((i) => i !== v) : [...x[k], v] }));

  const uploadThumb = async (file: File) => {
    setUploading(true);
    setError("");
    try {
      const { url } = await api.developerUploadImage(file);
      set("thumbnail", url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    if (!f.title.trim()) { setError("Title is required"); return; }
    setSaving(true);
    setError("");
    try {
      const s = await api.updateSubmission(sub._id, {
        ...f,
        tags: f.tags.split(",").map((t) => t.trim()).filter(Boolean),
        embedWidth: (Number(f.embedWidth) || null) as unknown as number, // null clears it
        embedHeight: (Number(f.embedHeight) || null) as unknown as number,
      });
      onSaved(s);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const dis = !editable;

  return (
    <Card title="Game details">
      <fieldset disabled={dis} className="space-y-4">
        <Field label="Title *">
          <input value={f.title} onChange={(e) => set("title", e.target.value)} maxLength={80} className={inputCls} style={inputStyle} />
        </Field>
        <Field label="Description *" hint={`${f.description.length}/4000 · at least 20 characters. What is the game about?`}>
          <textarea value={f.description} onChange={(e) => set("description", e.target.value)} rows={4} maxLength={4000} className={`${inputCls} resize-y`} style={inputStyle} />
        </Field>
        <Field label="How to play *" hint="Controls and goal, e.g. “Tap the matching number. Arrow keys to move.”">
          <textarea value={f.instructions} onChange={(e) => set("instructions", e.target.value)} rows={3} maxLength={2000} className={`${inputCls} resize-y`} style={inputStyle} />
        </Field>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Game engine *">
            <ThemedSelect value={f.engine} onChange={(v) => set("engine", v)} options={options.engines} placeholder="Select engine…" disabled={dis} />
          </Field>
          <Field label="Category *">
            <ThemedSelect value={f.category} onChange={(v) => set("category", v)} options={CATEGORIES} placeholder="Select category…" disabled={dis} />
          </Field>
        </div>

        <Field label="Thumbnail * (16:9, at least 512×288)">
          <input
            ref={imgRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden"
            onChange={(e) => { const file = e.target.files?.[0]; if (file) uploadThumb(file); e.target.value = ""; }}
          />
          <div
            onClick={() => !dis && !uploading && imgRef.current?.click()}
            className="w-full sm:w-80 aspect-video rounded-xl overflow-hidden relative flex items-center justify-center"
            style={{ ...inputStyle, cursor: dis ? "default" : uploading ? "wait" : "pointer" }}
          >
            {f.thumbnail ? (
              <Image src={f.thumbnail} alt="Thumbnail" fill unoptimized className="object-cover" />
            ) : (
              <span className="text-sm font-semibold" style={{ color: "var(--p-text-3)" }}>
                {uploading ? "Uploading…" : "Click to upload"}
              </span>
            )}
          </div>
        </Field>

        <Field label="Supported devices *">
          <Chips options={options.devices} selected={f.supportedDevices} onToggle={(v) => toggle("supportedDevices", v)} disabled={dis} />
        </Field>
        <Field label="Screen orientation">
          <Chips options={options.orientations} selected={[f.orientation]} onToggle={(v) => set("orientation", v)} disabled={dis} />
        </Field>
        <Field label="Game languages *">
          <Chips options={LANGUAGES} selected={f.languages} onToggle={(v) => toggle("languages", v)} disabled={dis} />
        </Field>
        <Field label="Game features">
          <Chips options={options.features} selected={f.features} onToggle={(v) => toggle("features", v)} disabled={dis} />
        </Field>
        <Field label="Tags" hint="Comma separated, e.g. math, kids, counting">
          <input value={f.tags} onChange={(e) => set("tags", e.target.value)} className={inputCls} style={inputStyle} />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Native width (px)">
            <input type="number" min={1} value={f.embedWidth} onChange={(e) => set("embedWidth", e.target.value)} placeholder="e.g. 1280" className={inputCls} style={inputStyle} />
          </Field>
          <Field label="Native height (px)">
            <input type="number" min={1} value={f.embedHeight} onChange={(e) => set("embedHeight", e.target.value)} placeholder="e.g. 720" className={inputCls} style={inputStyle} />
          </Field>
        </div>
        <Field label="Preview video URL" hint="Optional short gameplay clip (MP4) shown on hover.">
          <input value={f.previewVideo} onChange={(e) => set("previewVideo", e.target.value)} className={inputCls} style={inputStyle} />
        </Field>
        <Field label="Audience: gender">
          <Chips options={GENDER_OPTIONS} selected={f.genders} onToggle={(v) => toggle("genders", v)} disabled={dis} />
        </Field>
        <Field label="Audience: age groups">
          <Chips options={AGE_GROUP_OPTIONS} selected={f.ageGroups} onToggle={(v) => toggle("ageGroups", v)} disabled={dis} />
        </Field>
        <Field label="Published by">
          <input value={f.publisher} onChange={(e) => set("publisher", e.target.value)} maxLength={60} className={inputCls} style={inputStyle} />
        </Field>
      </fieldset>

      {error && <p className="text-sm mt-4" style={{ color: "var(--p-red)" }}>{error}</p>}
      {editable && (
        <div className="flex justify-end mt-5">
          <Btn onClick={save} disabled={saving || uploading}>{saving ? "Saving…" : "Save & continue"}</Btn>
        </div>
      )}
    </Card>
  );
}

// ── Step 2: build ───────────────────────────────────────────────────────

function BuildTab({
  sub, editable, onChange, onNext,
}: { sub: Submission; editable: boolean; onChange: (s: Submission) => void; onNext: () => void }) {
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [rechecking, setRechecking] = useState(false);
  const zipRef = useRef<HTMLInputElement>(null);

  const upload = async (file: File) => {
    if (!file.name.toLowerCase().endsWith(".zip")) { setError("Please choose a .zip file"); return; }
    setError("");
    setProgress(0);
    try {
      onChange(await api.uploadSubmissionBuild(sub._id, file, setProgress));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setProgress(null);
    }
  };

  const recheck = async () => {
    setRechecking(true);
    try { onChange(await api.recheckSubmission(sub._id)); } catch (e) { setError(e instanceof Error ? e.message : "Failed"); }
    finally { setRechecking(false); }
  };

  const b = sub.build;

  return (
    <div className="space-y-4">
      <Card title="Game build (ZIP)">
        <ul className="text-xs space-y-1 mb-4 list-disc pl-5" style={{ color: "var(--p-text-3)" }}>
          <li><b>index.html</b> at the root of the ZIP</li>
          <li>Up to 300 MB, all assets included (no external servers)</li>
          <li>Relative paths only (for Vite set <code>base: &quot;./&quot;</code>)</li>
          <li>Latin file names without spaces; no executables or server-side code</li>
          <li>No third-party ads or analytics. Playgama Bridge is supported.</li>
        </ul>
        {editable && (
          <>
            <input
              ref={zipRef} type="file" accept=".zip,application/zip,application/x-zip-compressed" className="hidden"
              onChange={(e) => { const file = e.target.files?.[0]; if (file) upload(file); e.target.value = ""; }}
            />
            <div
              onClick={() => progress === null && zipRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); const file = e.dataTransfer.files?.[0]; if (file && progress === null) upload(file); }}
              className="rounded-xl px-4 py-8 flex flex-col items-center justify-center gap-2 text-center"
              style={{ ...inputStyle, borderStyle: "dashed", cursor: progress === null ? "pointer" : "wait" }}
            >
              <span className="text-2xl">📦</span>
              <span className="text-sm font-semibold" style={{ color: "var(--p-text-2)" }}>
                {progress === null
                  ? b ? "Drop a new ZIP here or click to replace the build" : "Drop your game ZIP here or click to browse"
                  : progress < 100 ? `Uploading… ${progress}%` : "Extracting and running checks…"}
              </span>
              {progress !== null && (
                <div className="w-full max-w-sm h-1.5 rounded-full overflow-hidden" style={{ background: "var(--p-subtle-2)" }}>
                  <div className="h-full transition-all" style={{ width: `${progress}%`, background: "linear-gradient(135deg,#ff9800,#ff2975)" }} />
                </div>
              )}
            </div>
          </>
        )}
        {error && <p className="text-sm mt-3" style={{ color: "var(--p-red)" }}>{error}</p>}
      </Card>

      {b && (
        <Card
          title={<span>Automated checks <CheckSummaryBadge status={b.checkStatus} label={b.checkStatus.toUpperCase()} /></span>}
          right={
            <div className="flex gap-2">
              <a href={b.url} target="_blank" rel="noopener noreferrer"><Btn variant="ghost">Open <ExternalLinkIcon /></Btn></a>
              <Btn variant="ghost" onClick={recheck} disabled={rechecking}>{rechecking ? "Checking…" : "Re-run checks"}</Btn>
            </div>
          }
        >
          <p className="text-xs mb-3" style={{ color: "var(--p-faint)" }}>
            {b.originalName} · {formatBytes(b.sizeBytes)} · {b.fileCount} files · entry <code>{b.entry}</code> · uploaded {formatDate(b.uploadedAt)}
          </p>
          <CheckList items={b.checks} />
          {b.checkStatus === "fail" ? (
            <p className="text-sm mt-4 font-semibold" style={{ color: "var(--p-red)" }}>Fix the failed checks and upload a new ZIP.</p>
          ) : (
            <div className="flex justify-end mt-4"><Btn onClick={onNext}>Next: test the game <ArrowRightIcon /></Btn></div>
          )}
        </Card>
      )}
    </div>
  );
}

// ── Step 4: self-check & submit ─────────────────────────────────────────

function SubmitTab({
  sub, options, editable, onChange, onAnswer, onTest,
}: {
  sub: Submission; options: DeveloperOptions; editable: boolean; onChange: (s: Submission) => void;
  onAnswer: (id: string, fine: boolean) => void; onTest: () => void;
}) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const canSubmit = sub.status === "draft";

  const toggle = async (id: string) => {
    const next = sub.selfCheck.includes(id) ? sub.selfCheck.filter((x) => x !== id) : [...sub.selfCheck, id];
    onAnswer(id, next.includes(id)); // the steps in the Test tab show the same
    onChange({ ...sub, selfCheck: next }); // optimistic
    try { onChange(await api.updateSubmission(sub._id, { selfCheck: next })); }
    catch (e) { setError(e instanceof Error ? e.message : "Failed to save"); }
  };

  const submit = async () => {
    setBusy(true);
    setError("");
    try { onChange(await api.submitSubmission(sub._id, note)); setNote(""); }
    catch (e) { setError(e instanceof Error ? e.message : "Failed to submit"); }
    finally { setBusy(false); }
  };

  const blockers = sub.blockers ?? [];

  return (
    <div className="space-y-4">
      <Card title="Self-check" right={editable && sub.build && <Btn variant="ghost" onClick={onTest}>Check while playing</Btn>}>
        <p className="text-xs mb-3" style={{ color: "var(--p-text-3)" }}>
          Confirm each point. Moderators test the same things, and games that fail them are sent back.
        </p>
        <ul className="space-y-2">
          {options.selfCheck.map((item) => (
            <li key={item.id}>
              <label className="flex items-start gap-3 text-sm cursor-pointer rounded-xl px-3 py-2.5" style={{ background: "var(--p-subtle)", color: "var(--p-text-2)" }}>
                <input
                  type="checkbox"
                  disabled={!editable}
                  checked={sub.selfCheck.includes(item.id)}
                  onChange={() => toggle(item.id)}
                  className="w-4 h-4 mt-0.5 accent-orange-500 shrink-0"
                />
                {item.label}
              </label>
            </li>
          ))}
        </ul>
      </Card>

      <Card title="Send for review">
        {!canSubmit ? (
          <p className="text-sm" style={{ color: "var(--p-text-3)" }}>
            {sub.status === "submitted" || sub.status === "in_review"
              ? `Submitted ${formatDate(sub.submittedAt)}. You'll get a reply in the messages.`
              : sub.status === "approved"
                ? "Your game is live. Edit the details or upload a new build to submit an update."
                : "Make the requested changes first. Editing moves the game back to draft."}
          </p>
        ) : (
          <div className="space-y-3">
            {blockers.length > 0 ? (
              <div className="rounded-xl px-4 py-3" style={{ background: "rgba(255,41,117,0.08)", border: "1px solid rgba(251,191,36,0.3)" }}>
                <p className="text-sm font-bold mb-1" style={{ color: "var(--p-amber)" }}>Before you can submit:</p>
                <ul className="text-sm list-disc pl-5 space-y-0.5" style={{ color: "var(--p-text-2)" }}>
                  {blockers.map((b) => <li key={b}>{b}</li>)}
                </ul>
              </div>
            ) : (
              <p className="text-sm font-semibold" style={{ color: "var(--p-green)" }}>✓ Everything is ready.</p>
            )}
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional note for the moderator (what changed, test account, etc.)"
              rows={3}
              className={`${inputCls} resize-none`}
              style={inputStyle}
            />
            {error && <p className="text-sm" style={{ color: "var(--p-red)" }}>{error}</p>}
            <div className="flex justify-end">
              <Btn onClick={submit} disabled={busy || blockers.length > 0}>{busy ? "Submitting…" : "Submit for review"}</Btn>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
