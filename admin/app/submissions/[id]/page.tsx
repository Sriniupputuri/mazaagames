"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { siteUrl } from "@mazaa/shared/lib/urls";
import Link from "next/link";
import { ArrowLeftIcon, ExternalLinkIcon } from "@mazaa/shared/components/icons";
import Image from "next/image";
import { useParams } from "next/navigation";
import { api } from "@mazaa/shared/lib/api";
import { Submission } from "@mazaa/shared/types";
import { CATEGORY_METAS } from "@mazaa/shared/data/categoryContent";
import QaTool from "@mazaa/shared/components/dev/QaTool";
import ThemedSelect from "@mazaa/shared/components/ThemedSelect";
import {
  Btn, Card, CheckList, CheckSummaryBadge, MessageThread, Spinner, StatusBadge, Timeline,
  formatBytes, formatDate, inputCls, inputStyle,
} from "@mazaa/shared/components/dev/ui";

const CATEGORIES = CATEGORY_METAS.map((c) => c.category);

// What the moderator verifies by hand. Unchecked items can be sent to the developer.
const REVIEW_ITEMS = [
  { id: "loads", label: "Loads quickly and reaches gameplay without errors" },
  { id: "controls", label: "Controls work and the goal is clear from “How to play”" },
  { id: "mobile", label: "Works on phone/tablet sizes (if mobile is selected)" },
  { id: "pause", label: "Pauses and mutes when the tab is hidden" },
  { id: "ads", label: "Ads only at natural pauses; no third-party ads or trackers" },
  { id: "content", label: "Content is appropriate for the selected age groups" },
  { id: "quality", label: "No debug UI, placeholders, broken text or dead links" },
  { id: "metadata", label: "Title, description, thumbnail and category are accurate" },
];

type Action = "approve" | "request-changes" | "reject" | null;

export default function AdminSubmissionReview() {
  const { id } = useParams<{ id: string }>();
  const [sub, setSub] = useState<Submission | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [reviewChecks, setReviewChecks] = useState<string[]>([]);
  const [action, setAction] = useState<Action>(null);
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState("");
  const [featured, setFeatured] = useState(false);
  const [override, setOverride] = useState(false);
  const [showTest, setShowTest] = useState(false);
  // The reviewer must test the build before approving: a QA tool run, or a manual confirmation
  const [qaTested, setQaTested] = useState(false);
  const [manualTested, setManualTested] = useState(false);
  const markQaTested = useCallback(() => setQaTested(true), []);
  const actionRef = useRef<HTMLDivElement>(null);

  // The action buttons stay visible in the sticky header, so bring the form into view when one is opened
  useEffect(() => {
    if (action) actionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [action]);

  useEffect(() => {
    api.getAdminSubmission(id)
      .then((s) => { setSub(s); setCategory(s.category); })
      .catch((e) => setError(e.message));
  }, [id]);

  if (error && !sub) return <p className="text-sm" style={{ color: "var(--p-red)" }}>{error}</p>;
  if (!sub) return <Spinner />;

  const dev = typeof sub.developer === "object" ? sub.developer : null;
  const game = typeof sub.game === "object" ? sub.game : null;
  const reviewable = sub.status === "submitted" || sub.status === "in_review";
  const devTested = !!sub.qa && !!sub.build && sub.qa.buildFolder === sub.build.folder;

  const act = async (name: Parameters<typeof api.moderateSubmission>[1], body: Record<string, unknown> = {}) => {
    setBusy(true);
    setError("");
    try {
      setSub(await api.moderateSubmission(sub._id, name, body));
      setAction(null);
      setMessage("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed");
    } finally {
      setBusy(false);
    }
  };

  const openAction = (a: Action) => {
    setAction(a);
    setError("");
    if (a === "request-changes") {
      const missing = REVIEW_ITEMS.filter((i) => !reviewChecks.includes(i.id));
      setMessage(missing.length ? `Please fix the following before we can publish:\n${missing.map((i) => `• ${i.label}`).join("\n")}` : "");
    } else {
      setMessage("");
    }
  };

  const confirmAction = () => {
    if (action === "approve") {
      act("approve", { category, featured, message, override, reviewerTested: qaTested ? "qa" : manualTested ? "manual" : undefined });
    }
    else if (action) act(action, { message });
  };

  return (
    <div className="space-y-5">
      {/* Sticky header (desktop): title and moderation actions stay visible while scrolling.
          Negative margins stretch it over <main>'s padding so content scrolls cleanly under it. */}
      <div
        className="md:sticky md:-top-8 z-20 md:-mx-8 md:-mt-8 md:px-8 md:pt-8 pb-4 space-y-1"
        style={{ background: "rgba(255,248,244,0.86)", backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)", borderBottom: "1px solid rgba(22,0,66,0.08)" }}
      >
      <Link href="/submissions" className="inline-flex items-center gap-1.5 text-sm font-bold hover:opacity-80" style={{ color: "var(--p-text-3)" }}><ArrowLeftIcon /> Submissions</Link>

      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold break-words" style={{ color: "var(--p-text)" }}>{sub.title}</h1>
          <div className="flex items-center gap-3 mt-1 flex-wrap text-xs" style={{ color: "var(--p-text-3)" }}>
            <StatusBadge status={sub.status} />
            <span>by <b>{dev?.studioName || dev?.username}</b> ({dev?.email})</span>
            <span>submitted {formatDate(sub.submittedAt)}</span>
            {game && <a href={siteUrl(`/games/${game.slug}`)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold" style={{ color: "var(--p-green)" }}>live game <ExternalLinkIcon className="w-3.5 h-3.5" /></a>}
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          {sub.status === "submitted" && <Btn onClick={() => act("review")} disabled={busy}>Start review</Btn>}
          {reviewable && (
            <>
              <Btn variant="success" onClick={() => openAction("approve")} disabled={busy}>Approve & publish</Btn>
              <Btn variant="ghost" onClick={() => openAction("request-changes")} disabled={busy}>Request changes</Btn>
              <Btn variant="danger" onClick={() => openAction("reject")} disabled={busy}>Reject</Btn>
            </>
          )}
        </div>
      </div>
      </div>

      {error && <p className="text-sm" style={{ color: "var(--p-red)" }}>{error}</p>}

      {action && (
        <div ref={actionRef} className="scroll-mt-40">
        <Card title={{ approve: game ? "Approve update" : "Approve & publish", "request-changes": "Request changes", reject: "Reject game" }[action]}>
          <div className="space-y-3">
            {action === "approve" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <ThemedSelect value={category} onChange={setCategory} options={CATEGORIES} placeholder="Select category…" />
                <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer" style={{ color: "var(--p-text)" }}>
                  <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} className="w-4 h-4 accent-orange-500" />
                  Feature on the home page
                </label>
                <div className="sm:col-span-2 rounded-xl px-3 py-2.5 text-sm" style={{ background: "var(--p-subtle)" }}>
                  {qaTested ? (
                    <p className="font-semibold" style={{ color: "var(--p-green)" }}>✓ You tested this build in the QA tool.</p>
                  ) : (
                    <>
                      <p className="font-semibold mb-2" style={{ color: "var(--p-amber)" }}>
                        Test the game before publishing it: open the QA tool below and play for at least a few seconds.
                      </p>
                      <label className="flex items-center gap-2 font-semibold cursor-pointer" style={{ color: "var(--p-text)" }}>
                        <input type="checkbox" checked={manualTested} onChange={(e) => setManualTested(e.target.checked)} className="w-4 h-4 accent-orange-500" />
                        I played this build myself in another tab and it works.
                      </label>
                    </>
                  )}
                </div>
                {sub.build?.checkStatus === "fail" && (
                  <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer sm:col-span-2" style={{ color: "var(--p-red)" }}>
                    <input type="checkbox" checked={override} onChange={(e) => setOverride(e.target.checked)} className="w-4 h-4 accent-red-500" />
                    The build has failed automated checks. Publish anyway.
                  </label>
                )}
              </div>
            )}
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={action === "approve" ? 2 : 6}
              placeholder={action === "approve" ? "Optional note to the developer" : "Explain what the developer needs to change (required)"}
              className={`${inputCls} resize-y`}
              style={inputStyle}
            />
            <div className="flex justify-end gap-2">
              <Btn variant="ghost" onClick={() => setAction(null)}>Cancel</Btn>
              <Btn
                variant={action === "reject" ? "danger" : action === "approve" ? "success" : "primary"}
                onClick={confirmAction}
                disabled={busy || (action !== "approve" && !message.trim()) || (action === "approve" && sub.build?.checkStatus === "fail" && !override) || (action === "approve" && !qaTested && !manualTested)}
              >
                {busy ? "Working…" : "Confirm"}
              </Btn>
            </div>
          </div>
        </Card>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-5 items-start">
        <div className="space-y-4 min-w-0">
          {/* Play / test */}
          {sub.build ? (
            showTest ? (
              <QaTool submission={sub} onTested={markQaTested} />
            ) : (
              <Card title="Play & test">
                <p className="text-sm mb-3" style={{ color: "var(--p-text-3)" }}>
                  Run the game in the QA tool to watch errors, failed requests, FPS and Bridge events live, on desktop and phone sizes.
                </p>
                <div className="flex gap-2">
                  <Btn onClick={() => setShowTest(true)}>Open QA tool</Btn>
                  <a href={sub.build.url} target="_blank" rel="noopener noreferrer"><Btn variant="ghost">Open in new tab <ExternalLinkIcon /></Btn></a>
                </div>
              </Card>
            )
          ) : (
            <Card><p className="text-sm" style={{ color: "var(--p-red)" }}>No build uploaded.</p></Card>
          )}

          {/* Moderator checklist */}
          <Card title="Moderation checklist" right={<span className="text-xs" style={{ color: "var(--p-faint)" }}>{reviewChecks.length}/{REVIEW_ITEMS.length}</span>}>
            <ul className="space-y-2">
              {REVIEW_ITEMS.map((item) => (
                <li key={item.id}>
                  <label className="flex items-start gap-3 text-sm cursor-pointer rounded-xl px-3 py-2" style={{ background: "var(--p-subtle)", color: "var(--p-text-2)" }}>
                    <input
                      type="checkbox"
                      checked={reviewChecks.includes(item.id)}
                      onChange={() => setReviewChecks((c) => c.includes(item.id) ? c.filter((x) => x !== item.id) : [...c, item.id])}
                      className="w-4 h-4 mt-0.5 accent-orange-500 shrink-0"
                    />
                    {item.label}
                  </label>
                </li>
              ))}
            </ul>
            <p className="text-xs mt-2" style={{ color: "var(--p-faint)" }}>Unchecked items are pre-filled when you request changes.</p>
          </Card>

          {sub.build && (
            <Card
              title={<span>Automated build checks <CheckSummaryBadge status={sub.build.checkStatus} label={sub.build.checkStatus.toUpperCase()} /></span>}
              right={<Btn variant="ghost" onClick={() => act("recheck")} disabled={busy}>Re-run</Btn>}
            >
              <p className="text-xs mb-3" style={{ color: "var(--p-faint)" }}>
                {sub.build.originalName} · {formatBytes(sub.build.sizeBytes)} · {sub.build.fileCount} files · entry <code>{sub.build.entry}</code>
              </p>
              <CheckList items={sub.build.checks} />
            </Card>
          )}

          <Card
            title={<span>Developer&apos;s test run <CheckSummaryBadge status={devTested ? sub.qa!.status : undefined} label={devTested ? sub.qa!.status.toUpperCase() : "not run"} /></span>}
            right={devTested ? <span className="text-xs" style={{ color: "var(--p-faint)" }}>{sub.qa!.device} · {formatDate(sub.qa!.testedAt)}</span> : null}
          >
            {devTested ? (
              <div className="space-y-3">
                <CheckList items={sub.qa!.findings} />
                {sub.qa!.log.length > 0 && (
                  <details>
                    <summary className="text-xs font-bold cursor-pointer" style={{ color: "var(--p-text-3)" }}>Log ({sub.qa!.log.length})</summary>
                    <div className="font-mono text-xs space-y-1 max-h-64 overflow-y-auto modal-scroll rounded-xl p-3 mt-2" style={{ background: "#000", color: "#cbd5e1" }}>
                      {sub.qa!.log.map((l, i) => <p key={i} className="break-all">[{l.kind}] {l.message}</p>)}
                    </div>
                  </details>
                )}
              </div>
            ) : (
              <p className="text-sm" style={{ color: "var(--p-text-3)" }}>No test result for the current build.</p>
            )}
          </Card>

          {/* Details */}
          <Card title="Game details">
            <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-4">
              <div className="aspect-video rounded-xl overflow-hidden relative" style={{ background: "var(--p-subtle)" }}>
                {sub.thumbnail && <Image src={sub.thumbnail} alt={sub.title} fill unoptimized className="object-cover" />}
              </div>
              <dl className="grid grid-cols-[110px_1fr] gap-x-3 gap-y-1.5 text-sm">
                {[
                  ["Category", sub.category],
                  ["Engine", sub.engine],
                  ["Devices", sub.supportedDevices.join(", ")],
                  ["Orientation", sub.orientation],
                  ["Languages", sub.languages.join(", ")],
                  ["Features", sub.features.join(", ") || "—"],
                  ["Tags", sub.tags.join(", ") || "—"],
                  ["Native size", sub.embedWidth && sub.embedHeight ? `${sub.embedWidth}×${sub.embedHeight}` : "—"],
                  ["Audience", `${sub.genders.join(", ")} · ${sub.ageGroups.join(", ")}`],
                  ["Publisher", sub.publisher],
                ].map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="font-bold" style={{ color: "var(--p-faint)" }}>{k}</dt>
                    <dd className="break-words" style={{ color: "var(--p-text-2)" }}>{v || "—"}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <h3 className="text-xs font-bold mt-4 mb-1" style={{ color: "var(--p-faint)" }}>Description</h3>
            <p className="text-sm whitespace-pre-wrap" style={{ color: "var(--p-text-2)" }}>{sub.description || "—"}</p>
            <h3 className="text-xs font-bold mt-4 mb-1" style={{ color: "var(--p-faint)" }}>How to play</h3>
            <p className="text-sm whitespace-pre-wrap" style={{ color: "var(--p-text-2)" }}>{sub.instructions || "—"}</p>
          </Card>
        </div>

        <aside className="space-y-4">
          <Card title="Messages">
            <MessageThread
              messages={sub.messages}
              onSend={async (text) => { setSub(await api.moderateSubmission(sub._id, "messages", { text })); }}
              placeholder="Message the developer…"
            />
          </Card>
          <Card title="History"><Timeline history={sub.history} /></Card>
        </aside>
      </div>
    </div>
  );
}
