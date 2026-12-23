"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { QaLogEntry, QaRun, Submission } from "../../types";
import { Btn, Card, CheckList } from "./ui";
import { qaGameUrl } from "../../lib/gameUrls";

/*
 * In-browser QA tool (like Playgama's "Test Game"). It plays the uploaded build
 * in an iframe at a chosen device size. The backend injects a reporter script
 * into the game when it is loaded with ?mazaa_qa=1; the reporter posts
 * errors, failed requests, FPS/memory samples and Playgama Bridge events here.
 * The measurements are sent to the server, which scores them.
 */

const DEVICES = [
  { id: "desktop",   label: "Desktop",          w: 1280, h: 720 },
  { id: "laptop",    label: "Laptop",           w: 1024, h: 640 },
  { id: "tablet",    label: "Tablet",           w: 820,  h: 1180 },
  { id: "phone",     label: "Phone portrait",   w: 390,  h: 844 },
  { id: "phone-l",   label: "Phone landscape",  w: 844,  h: 390 },
] as const;

const LOG_COLORS: Record<string, string> = {
  "js-error": "#f87171",
  "resource-error": "#ffa726",
  console: "#fbbf24",
  "game-ready": "#4ade80",
  bridge: "#60a5fa",
  "bridge-message": "#60a5fa",
  "ad-call": "#c084fc",
  info: "#94a3b8",
};

/** Height taken on the screen around the game: the site's top bar, and the card's title and buttons. */
const AROUND_GAME = 232;

interface Metrics {
  startedAt: number;
  loadTimeMs?: number;
  readyTimeMs?: number;
  fps: number[];
  peakMemoryMb?: number;
  jsErrors: number;
  resourceErrors: number;
  consoleErrors: number;
  bridgeDetected: boolean;
  gameReadySignal: boolean;
  adCalls: string[];
  canvasCount: number;
  reporter: boolean;
}

const freshMetrics = (): Metrics => ({
  startedAt: Date.now(), fps: [], jsErrors: 0, resourceErrors: 0, consoleErrors: 0,
  bridgeDetected: false, gameReadySignal: false, adCalls: [], canvasCount: 0, reporter: false,
});

/** What a test run has shown so far. */
export interface TestProgress {
  device: string;
  deviceLabel: string;
  loadTimeMs?: number;
  jsErrors: number;
  resourceErrors: number;
  consoleErrors: number;
  adCalls: number;
  /** Playgama Bridge was found, so its ads are counted in adCalls */
  bridge: boolean;
  playedMs: number;
  /** The tester clicked into the game */
  touched: boolean;
  /** "Simulate tab hidden" was used */
  hiddenTried: boolean;
}

interface Props {
  submission: Submission;
  /** Persists the run; omit to make the tool view-only. */
  onSave?: (run: QaRun) => Promise<void>;
  /** Called once a run has loaded the game and played long enough to count as a test. */
  onTested?: () => void;
  /** Called all through a run with what it has shown so far. */
  onProgress?: (progress: TestProgress) => void;
}

export default function QaTool({ submission, onSave, onTested, onProgress }: Props) {
  const build = submission.build!;
  const [deviceId, setDeviceId] = useState<(typeof DEVICES)[number]["id"]>(
    submission.supportedDevices.includes("Desktop") || submission.supportedDevices.length === 0 ? "desktop" : "phone"
  );
  const device = DEVICES.find((d) => d.id === deviceId)!;
  const [runKey, setRunKey] = useState(0);
  const [running, setRunning] = useState(false);
  const [metrics, setMetrics] = useState<Metrics>(freshMetrics);
  const [log, setLog] = useState<QaLogEntry[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const [hidden, setHidden] = useState(false);
  const [hiddenTried, setHiddenTried] = useState(false);
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  const src = useMemo(
    () => qaGameUrl(build.url, runKey),
    [build.url, runKey]
  );

  const pushLog = useCallback((kind: string, message: string, t?: number) => {
    setLog((l) => [...l.slice(-299), { kind, message, t }]);
  }, []);

  // Fit the whole device frame into the space on the screen, so nothing of the game is cut off.
  // In full screen it may also grow.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const fit = () => setScale(
      document.fullscreenElement === el
        ? Math.min(el.clientWidth / device.w, el.clientHeight / device.h)
        : Math.min(1, (el.clientWidth - 2) / device.w, Math.max(240, window.innerHeight - AROUND_GAME) / device.h)
    );
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    window.addEventListener("resize", fit);
    document.addEventListener("fullscreenchange", fit);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", fit);
      document.removeEventListener("fullscreenchange", fit);
    };
  }, [device.w, device.h]);

  // Elapsed timer while a run is active
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setElapsed(Date.now() - metrics.startedAt), 500);
    return () => clearInterval(id);
  }, [running, metrics.startedAt]);

  // The game runs on another site, so clicks in it can't be seen; but this page then loses the focus to it
  useEffect(() => {
    if (!running) return;
    const onBlur = () => { if (document.activeElement === iframeRef.current) setTouched(true); };
    window.addEventListener("blur", onBlur);
    return () => window.removeEventListener("blur", onBlur);
  }, [running]);

  useEffect(() => {
    if (!running) return;
    onProgress?.({
      device: device.id, deviceLabel: device.label, loadTimeMs: metrics.loadTimeMs, jsErrors: metrics.jsErrors,
      resourceErrors: metrics.resourceErrors, consoleErrors: metrics.consoleErrors, adCalls: metrics.adCalls.length, bridge: metrics.bridgeDetected,
      playedMs: elapsed, touched, hiddenTried,
    });
  }, [running, onProgress, device, metrics, elapsed, touched, hiddenTried]);

  // Messages from the injected reporter
  useEffect(() => {
    if (!running) return;
    const onMessage = (e: MessageEvent) => {
      if (e.source !== iframeRef.current?.contentWindow) return;
      const msg = e.data as { source?: string; kind?: string; data?: Record<string, unknown>; t?: number };
      // "mythri-qa" is what builds uploaded before the rebrand still send
      if ((msg?.source !== "mazaa-qa" && msg?.source !== "mythri-qa") || !msg.kind) return;
      const d = msg.data ?? {};
      const since = Date.now() - metrics.startedAt;

      setMetrics((m) => {
        const n = { ...m };
        switch (msg.kind) {
          case "reporter-ready": n.reporter = true; break;
          case "load": n.loadTimeMs ??= since; break;
          case "game-ready": n.gameReadySignal = true; n.readyTimeMs ??= since; break;
          case "bridge": n.bridgeDetected = true; break;
          case "js-error": n.jsErrors++; break;
          case "resource-error": n.resourceErrors++; break;
          case "console": if (d.level === "error") n.consoleErrors++; break;
          case "ad-call": n.adCalls = [...n.adCalls, String(d.type)]; break;
          case "canvas": n.canvasCount = Number(d.count) || 0; break;
          case "perf":
            if (!d.hidden && typeof d.fps === "number") n.fps = [...n.fps.slice(-59), d.fps];
            if (typeof d.memMb === "number") n.peakMemoryMb = Math.max(n.peakMemoryMb ?? 0, d.memMb);
            break;
        }
        return n;
      });

      const t = msg.t;
      switch (msg.kind) {
        case "js-error": pushLog("js-error", `${d.message}${d.source ? ` (${String(d.source).split("/").pop()}:${d.line})` : ""}`, t); break;
        case "resource-error": pushLog("resource-error", `Failed to load ${d.url}${d.status ? ` (HTTP ${d.status})` : ""}`, t); break;
        case "console": pushLog("console", `console.${d.level}: ${d.message}`, t); break;
        case "game-ready": pushLog("game-ready", `Game reported ready (${d.via ?? d.message ?? "game_ready"})`, t); break;
        case "bridge": pushLog("bridge", "Playgama Bridge detected", t); break;
        case "bridge-message": pushLog("bridge-message", `bridge.platform.sendMessage("${d.message}")`, t); break;
        case "ad-call": pushLog("ad-call", `Ad requested: ${d.type}`, t); break;
        case "load": pushLog("info", "Page load event fired", t); break;
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [running, metrics.startedAt, pushLog]);

  const start = () => {
    setMetrics(freshMetrics());
    setLog([{ kind: "info", message: `Started test on ${device.label} (${device.w}×${device.h})`, t: 0 }]);
    setElapsed(0);
    setHidden(false);
    setHiddenTried(false);
    setTouched(false);
    setSaveMsg("");
    setRunKey((k) => k + 1);
    setRunning(true);
    cardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const stop = () => setRunning(false);

  const toggleHidden = () => {
    const next = !hidden;
    setHidden(next);
    setHiddenTried(true);
    // Sent under both names: builds uploaded before the rebrand listen for "mythri-qa-host"
    for (const source of ["mazaa-qa-host", "mythri-qa-host"]) {
      iframeRef.current?.contentWindow?.postMessage({ source, kind: "visibility", hidden: next }, "*");
    }
    pushLog("info", next ? "Simulated: tab hidden — the game should pause and mute" : "Simulated: tab visible again");
  };

  const avgFps = metrics.fps.length ? metrics.fps.reduce((a, b) => a + b, 0) / metrics.fps.length : undefined;

  const run: QaRun = {
    buildFolder: build.folder,
    device: device.label,
    loaded: metrics.loadTimeMs !== undefined,
    loadTimeMs: metrics.loadTimeMs,
    readyTimeMs: metrics.readyTimeMs,
    avgFps,
    peakMemoryMb: metrics.peakMemoryMb,
    jsErrors: metrics.jsErrors,
    resourceErrors: metrics.resourceErrors,
    consoleErrors: metrics.consoleErrors,
    bridgeDetected: metrics.bridgeDetected,
    gameReadySignal: metrics.gameReadySignal,
    adCalls: metrics.adCalls,
    canvasCount: metrics.canvasCount,
    log,
  };

  const save = async () => {
    if (!onSave) return;
    setSaving(true);
    setSaveMsg("");
    try {
      await onSave(run);
      setRunning(false);
      setSaveMsg("Results saved.");
    } catch (e) {
      setSaveMsg(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const minRunMs = 8000;
  const canSave = !!onSave && runKey > 0 && (elapsed >= minRunMs || metrics.loadTimeMs !== undefined && elapsed >= 4000);

  // A run counts as a real test once the game loaded and was played for a while
  const testedLongEnough = running && metrics.loadTimeMs !== undefined && elapsed >= minRunMs;
  useEffect(() => {
    if (testedLongEnough) onTested?.();
  }, [testedLongEnough, onTested]);

  const stat = (label: string, value: string, tone: "ok" | "warn" | "bad" | "neutral" = "neutral") => (
    <div className="rounded-xl px-3 py-2" style={{ background: "var(--p-subtle)" }}>
      <p className="text-[11px] font-bold uppercase tracking-wide" style={{ color: "var(--p-faint)" }}>{label}</p>
      <p className="text-sm font-extrabold" style={{ color: { ok: "var(--p-green)", warn: "var(--p-amber)", bad: "var(--p-red)", neutral: "var(--p-text)" }[tone] }}>{value}</p>
    </div>
  );

  return (
    <div ref={cardRef} className="space-y-4 scroll-mt-[4.75rem]">
      <Card
        title="Game test"
        right={
          <div className="flex flex-wrap gap-2">
            {DEVICES.map((d) => (
              <button
                key={d.id}
                onClick={() => setDeviceId(d.id)}
                disabled={running}
                className="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                style={
                  d.id === deviceId
                    ? { background: "rgba(255,152,0,0.18)", color: "#ff9800", border: "1px solid rgba(255,152,0,0.4)" }
                    : { background: "var(--p-subtle)", color: "var(--p-text-3)", border: "1px solid var(--p-input-border)" }
                }
              >
                {d.label}
              </button>
            ))}
          </div>
        }
      >
        <div ref={stageRef} className="w-full flex justify-center items-center rounded-xl overflow-hidden" style={{ background: "#000", minHeight: 200 }}>
          <div style={{ width: device.w * scale, height: device.h * scale, position: "relative" }}>
            {running || runKey > 0 ? (
              <iframe
                key={runKey}
                ref={iframeRef}
                src={running ? src : "about:blank"}
                title="Game test"
                allow="autoplay; gamepad; fullscreen"
                sandbox="allow-scripts allow-same-origin allow-forms allow-pointer-lock allow-popups"
                style={{
                  width: device.w, height: device.h, border: 0,
                  transform: `scale(${scale})`, transformOrigin: "top left",
                  position: "absolute", top: 0, left: 0, background: "#000",
                }}
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center px-6">
                <p className="text-sm font-semibold" style={{ color: "var(--p-text-2)" }}>
                  Start the test, then play for a minute: go through menus, play a round, trigger an ad, switch tabs.
                </p>
                <Btn onClick={start}>▶ Start test</Btn>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 mt-4">
          {running ? (
            <>
              <Btn variant="ghost" onClick={start}>↻ Restart</Btn>
              <Btn variant="ghost" onClick={toggleHidden}>{hidden ? "Show tab again" : "Simulate tab hidden"}</Btn>
              <Btn variant="ghost" onClick={stop}>■ Stop</Btn>
              {document.fullscreenEnabled && (
                <Btn onClick={() => { stageRef.current?.requestFullscreen().then(() => iframeRef.current?.focus()).catch(() => {}); }}>⛶ Full screen</Btn>
              )}
            </>
          ) : runKey > 0 ? (
            <Btn variant="ghost" onClick={start}>▶ Run again</Btn>
          ) : null}
          <span className="text-xs font-semibold ml-1" style={{ color: "var(--p-faint)" }}>
            {running ? `Running ${Math.floor(elapsed / 1000)}s` : runKey > 0 ? "Stopped" : ""}
            {running && !metrics.reporter && elapsed > 5000 ? " · reporter not connected (is the backend reachable?)" : ""}
          </span>
          {onSave && (
            <div className="ml-auto flex items-center gap-3">
              {saveMsg && <span className="text-xs font-semibold" style={{ color: saveMsg === "Results saved." ? "var(--p-green)" : "var(--p-red)" }}>{saveMsg}</span>}
              <Btn variant="success" onClick={save} disabled={!canSave || saving}>
                {saving ? "Saving…" : "Finish & save results"}
              </Btn>
            </div>
          )}
        </div>
        {onSave && runKey > 0 && !canSave && (
          <p className="text-xs mt-2" style={{ color: "var(--p-faint)" }}>Play for a few seconds before saving so the tool can measure load time and frame rate.</p>
        )}
      </Card>

      {runKey > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {stat("Loaded", metrics.loadTimeMs !== undefined ? `${(metrics.loadTimeMs / 1000).toFixed(1)}s` : running ? "…" : "No",
            metrics.loadTimeMs === undefined ? (running ? "neutral" : "bad") : metrics.loadTimeMs > 10000 ? "warn" : "ok")}
          {stat("Ready signal", metrics.gameReadySignal ? `${((metrics.readyTimeMs ?? 0) / 1000).toFixed(1)}s` : "—",
            metrics.gameReadySignal ? "ok" : metrics.bridgeDetected ? "warn" : "neutral")}
          {stat("Avg FPS", avgFps !== undefined ? avgFps.toFixed(0) : "—", avgFps === undefined ? "neutral" : avgFps < 20 ? "warn" : "ok")}
          {stat("Peak memory", metrics.peakMemoryMb !== undefined ? `${metrics.peakMemoryMb} MB` : "n/a",
            (metrics.peakMemoryMb ?? 0) > 1024 ? "warn" : "neutral")}
          {stat("JS errors", String(metrics.jsErrors), metrics.jsErrors ? "bad" : "ok")}
          {stat("Failed requests", String(metrics.resourceErrors), metrics.resourceErrors ? "warn" : "ok")}
          {stat("Console errors", String(metrics.consoleErrors), metrics.consoleErrors ? "warn" : "ok")}
          {stat("Playgama Bridge", metrics.bridgeDetected ? "Detected" : "Not used")}
        </div>
      )}

      {runKey > 0 && (
        <Card title={`Live log (${log.length})`}>
          <div className="font-mono text-xs space-y-1 max-h-72 overflow-y-auto modal-scroll rounded-xl p-3" style={{ background: "#000" }}>
            {log.map((l, i) => (
              <p key={i} className="break-all" style={{ color: LOG_COLORS[l.kind] ?? "#cbd5e1" }}>
                <span style={{ color: "#475569" }}>{l.t !== undefined ? `${(l.t / 1000).toFixed(1)}s `.padStart(7) : "       "}</span>
                {l.message}
              </p>
            ))}
          </div>
        </Card>
      )}

      {submission.qa && submission.qa.buildFolder === build.folder && (
        <Card
          title="Last saved test result"
          right={<span className="text-xs" style={{ color: "var(--p-faint)" }}>{submission.qa.device} · {new Date(submission.qa.testedAt).toLocaleString()}</span>}
        >
          <CheckList items={submission.qa.findings} />
        </Card>
      )}
    </div>
  );
}
