"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeftIcon, ArrowRightIcon, ExternalLinkIcon } from "@/components/icons";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { DeveloperOptions, Submission } from "@/types";
import { CATEGORY_METAS } from "@/data/categoryContent";
import { GENDER_OPTIONS, AGE_GROUP_OPTIONS } from "@/data/gameMeta";
import QaTool from "@/components/dev/QaTool";
import ThemedSelect from "@/components/ThemedSelect";
import {
  Btn, Card, CheckList, CheckSummaryBadge, Chips, Field, MessageThread, Spinner, StatusBadge, STATUS_META,
  Timeline, formatBytes, formatDate, inputCls, inputStyle,
} from "@/components/dev/ui";

const CATEGORIES = CATEGORY_METAS.map((c) => c.category);
const LANGUAGES = [
  "English", "Hindi", "Telugu", "Tamil", "Kannada", "Malayalam", "Bengali", "Marathi", "Spanish", "Portuguese",
  "French", "German", "Italian", "Russian", "Turkish", "Arabic", "Indonesian", "Japanese", "Korean", "Chinese", "No text",
];
const EDITABLE = ["draft", "changes_requested", "rejected", "approved"];

type Tab = "details" | "build" | "test" | "submit";

export default function SubmissionEditor() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [sub, setSub] = useState<Submission | null>(null);
  const [options, setOptions] = useState<DeveloperOptions | null>(null);
  const [tab, setTab] = useState<Tab>("details");
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api.getSubmission(id), api.developerOptions()])
      .then(([s, o]) => {
        setSub(s);
        setOptions(o);
        // Jump to the first unfinished step
        if (s.build && !(s.qa && s.qa.buildFolder === s.build.folder)) setTab("test");
        else if (s.build) setTab("submit");
      })
      .catch((e) => setError(e.message));
  }, [id]);

  if (error && !sub) return <p className="text-sm" style={{ color: "var(--p-red)" }}>{error}</p>;
  if (!sub || !options) return <Spinner />;

  const editable = EDITABLE.includes(sub.status);
  const game = typeof sub.game === "object" ? sub.game : null;
  const tested = !!sub.qa && !!sub.build && sub.qa.buildFolder === sub.build.folder;

  const tabs: { id: Tab; label: string; done: boolean }[] = [
    { id: "details", label: "1. Details", done: !!(sub.title && sub.description.length >= 20 && sub.instructions && sub.engine && sub.category && sub.thumbnail) },
    { id: "build", label: "2. Build", done: !!sub.build && sub.build.checkStatus !== "fail" },
    { id: "test", label: "3. Test", done: tested && sub.qa!.status !== "fail" },
    { id: "submit", label: "4. Submit", done: !["draft", "changes_requested", "rejected"].includes(sub.status) },
  ];

  const withdraw = async () => {
    try { setSub(await api.withdrawSubmission(sub._id)); } catch (e) { setError(e instanceof Error ? e.message : "Failed"); }
  };

  const remove = async () => {
    if (!confirm(`Delete "${sub.title}"? This cannot be undone.`)) return;
    try {
      await api.deleteSubmission(sub._id);
      router.push("/developer");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete");
    }
  };

  return (
    // Desktop: the page fills the window below the 64px top bar (minus <main>'s 2rem top/bottom
    // padding). The header stays put with no background, and only the area below it scrolls,
    // so nothing ever passes behind the title.
    <div className="space-y-5 md:space-y-0 md:flex md:flex-col md:h-[calc(100dvh-8rem)]">
      <div className="pb-4 space-y-1 md:shrink-0">
      <Link href="/developer" className="inline-flex items-center gap-1.5 text-sm font-bold hover:opacity-80" style={{ color: "var(--p-text-3)" }}><ArrowLeftIcon /> All games</Link>

      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold break-words" style={{ color: "var(--p-text)" }}>{sub.title}</h1>
          <div className="flex items-center gap-3 mt-1 flex-wrap">
            <StatusBadge status={sub.status} />
            <span className="text-xs" style={{ color: "var(--p-text-3)" }}>{STATUS_META[sub.status].hint}</span>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          {game && (
            <a href={`/games/${game.slug}`} target="_blank" rel="noopener noreferrer">
              <Btn variant="success">▶ View live game</Btn>
            </a>
          )}
          {sub.status === "submitted" && <Btn variant="ghost" onClick={withdraw}>Withdraw to edit</Btn>}
          {!game && editable && <Btn variant="danger" onClick={remove}>Delete</Btn>}
        </div>
      </div>
      </div>

      {/* Scrolling body; small padding keeps card shadows from being clipped */}
      <div className="space-y-5 md:flex-1 md:min-h-0 md:overflow-y-auto md:-mx-3 md:px-3 md:pt-1 md:pb-4">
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
      {error && <Notice color="var(--p-red)">{error}</Notice>}

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5 items-start">
        <div className="space-y-4 min-w-0">
          <div className="flex gap-1 p-1 rounded-xl overflow-x-auto" style={{ background: "var(--p-subtle)" }}>
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className="flex-1 min-w-max px-3 py-2 rounded-lg text-sm font-bold cursor-pointer whitespace-nowrap"
                style={tab === t.id ? { background: "linear-gradient(135deg,#ff9800,#ff2975)", color: "#fff" } : { color: "var(--p-text-3)" }}
              >
                {t.done ? "✓ " : ""}{t.label}
              </button>
            ))}
          </div>

          {tab === "details" && <DetailsTab sub={sub} options={options} editable={editable} onSaved={(s) => { setSub(s); setTab("build"); }} />}
          {tab === "build" && <BuildTab sub={sub} editable={editable} onChange={setSub} onNext={() => setTab("test")} />}
          {tab === "test" && (
            sub.build ? (
              <QaTool
                submission={sub}
                onSave={editable ? async (run) => { setSub(await api.saveQaRun(sub._id, run)); } : undefined}
              />
            ) : (
              <Card><p className="text-sm" style={{ color: "var(--p-text-3)" }}>Upload a build first.</p></Card>
            )
          )}
          {tab === "submit" && <SubmitTab sub={sub} options={options} editable={editable} onChange={setSub} />}
        </div>

        <aside className="space-y-4">
          <Card title="Messages with moderators">
            <MessageThread
              messages={sub.messages}
              onSend={async (text) => setSub(await api.sendDeveloperMessage(sub._id, text))}
              placeholder="Ask a question or explain a fix…"
            />
          </Card>
          <Card title="History">
            <Timeline history={sub.history} />
          </Card>
        </aside>
      </div>
      </div>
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
  sub, options, editable, onChange,
}: { sub: Submission; options: DeveloperOptions; editable: boolean; onChange: (s: Submission) => void }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const canSubmit = sub.status === "draft";

  const toggle = async (id: string) => {
    const next = sub.selfCheck.includes(id) ? sub.selfCheck.filter((x) => x !== id) : [...sub.selfCheck, id];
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
      <Card title="Self-check">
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
