"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import { Icon } from "@iconify/react";
import { Game, PLAYER_REPORT_REASONS } from "@mazaa/shared/types";
import { api } from "@mazaa/shared/lib/api";
import { isHostedGame, liveGameUrl } from "@mazaa/shared/lib/gameUrls";
import FavoriteButton from "@/components/FavoriteButton";
import LikeDislikeButtons from "@/components/LikeDislikeButtons";
import usePlayTime from "@/components/usePlayTime";

interface GamePlayerProps {
  game: Game;
  /** The most-played game on the site */
  hottest?: boolean;
  /** "Play Now" was pressed */
  onPlay?: () => void;
}

const ROUND = "h-10 sm:h-12 flex items-center justify-center gap-2 rounded-full bg-white/10 text-white/85 hover:text-white hover:bg-white/20 transition-colors cursor-pointer focus-visible:outline-2";

// A game that has not finished loading after this long is shown as broken
const LOAD_TIMEOUT_MS = 30000;
// Most automatic error reports one page view may send
const MAX_AUTO_REPORTS = 5;

export default function GamePlayer({ game, hottest = false, onPlay }: GamePlayerProps) {
  // The game itself is only loaded once "Play Now" is pressed
  const [started, setStarted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<string>(PLAYER_REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState("");
  const [reportState, setReportState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [reportError, setReportError] = useState("");
  const reporterSeen = useRef(false);
  const autoReports = useRef(new Set<string>());
  const reloadKeyRef = useRef(0);
  useEffect(() => { reloadKeyRef.current = reloadKey; }, [reloadKey]);
  const [progress, setProgress] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [useCssRotate, setUseCssRotate] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Sync fullscreen state with browser Escape key
  useEffect(() => {
    const handler = () => {
      const isFullscreen = !!document.fullscreenElement;
      setFullscreen(isFullscreen);
      if (!isFullscreen) {
        setUseCssRotate(false);
        try {
          screen.orientation?.unlock?.();
        } catch {
          // ignore
        }
      }
    };
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  // Track narrow, portrait viewports so the CSS landscape-rotate fallback
  // (for browsers without Screen Orientation lock, e.g. iOS Safari) only
  // ever applies on mobile.
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 900px) and (orientation: portrait)");
    const update = () => setIsPortraitMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const toggleFullscreen = async () => {
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (o: string) => Promise<void>;
    };
    if (!document.fullscreenElement) {
      await containerRef.current?.requestFullscreen?.();
      if (typeof orientation?.lock === "function") {
        try {
          await orientation.lock("landscape");
          setUseCssRotate(false);
        } catch {
          // Orientation lock denied/unsupported in this fullscreen context —
          // fall back to a CSS rotate so mobile still gets a landscape view.
          setUseCssRotate(true);
        }
      } else {
        // No Screen Orientation lock API at all (e.g. iOS Safari).
        setUseCssRotate(true);
      }
    } else {
      setUseCssRotate(false);
      try {
        screen.orientation?.unlock?.();
      } catch {
        // ignore
      }
      await document.exitFullscreen?.();
    }
  };

  const forceLandscape = fullscreen && useCssRotate && isPortraitMobile;

  // Games uploaded to Mazaa (our server or the R2 CDN) carry a small error reporter.
  // It tells us when the game really finished loading, and about errors players hit.
  const gameId = game._id ?? game.id;
  const startPlay = usePlayTime(gameId, started && loaded && !loadFailed && !error);
  const isHosted = isHostedGame(game.embedUrl);
  const iframeSrc = isHosted ? liveGameUrl(game.embedUrl) : game.embedUrl;

  const autoReport = useCallback((kind: "js-error" | "resource-error" | "load-failed", message: string) => {
    if (!gameId) return;
    const key = `${kind}|${message}`;
    if (autoReports.current.has(key) || autoReports.current.size >= MAX_AUTO_REPORTS) return;
    autoReports.current.add(key);
    api.reportGameIssue(gameId, { source: "auto", kind, message }).catch(() => {});
  }, [gameId]);

  const markLoadFailed = useCallback((reason: string) => {
    setLoadFailed(true);
    setLoaded(true);
    autoReport("load-failed", reason);
  }, [autoReport]);

  // Messages from the injected reporter
  useEffect(() => {
    if (!isHosted) return;
    const onMessage = (e: MessageEvent) => {
      if (e.source !== iframeRef.current?.contentWindow) return;
      const msg = e.data as { source?: string; kind?: string; data?: { message?: string; url?: string } };
      // "mythri-live" is what games uploaded before the rebrand still send
      if (msg?.source !== "mazaa-live" && msg?.source !== "mythri-live") return;
      switch (msg.kind) {
        case "reporter-ready": reporterSeen.current = true; break;
        case "load": setLoaded(true); break;
        case "js-error": autoReport("js-error", String(msg.data?.message ?? "Unknown error")); break;
        case "resource-error": autoReport("resource-error", `Failed to load ${msg.data?.url ?? "a file"}`); break;
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [isHosted, autoReport]);

  // Give up if the game never finishes loading
  useEffect(() => {
    if (!started || loaded) return;
    const id = setTimeout(() => markLoadFailed(`Did not finish loading within ${LOAD_TIMEOUT_MS / 1000}s`), LOAD_TIMEOUT_MS);
    return () => clearTimeout(id);
  }, [started, loaded, reloadKey, markLoadFailed]);

  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(id);
  }, [copied]);

  const handleIframeLoad = () => {
    if (!isHosted) { setLoaded(true); return; }
    // For hosted games the reporter's "load" message is the real signal. If the
    // frame finished loading but the reporter never started, the page was not the
    // game at all (e.g. a 404 because the build files are missing).
    const attempt = reloadKey;
    setTimeout(() => {
      if (attempt === reloadKeyRef.current && !reporterSeen.current) markLoadFailed("Game page did not load (missing build files?)");
    }, 1500);
  };

  const retry = () => {
    reporterSeen.current = false;
    setLoadFailed(false);
    setError(false);
    setLoaded(false);
    setReloadKey((k) => k + 1);
  };

  const openReport = async (reason?: string) => {
    if (document.fullscreenElement) await document.exitFullscreen?.().catch(() => {});
    setReportReason(reason ?? PLAYER_REPORT_REASONS[0]);
    setReportDetails("");
    setReportState("idle");
    setReportError("");
    setReportOpen(true);
  };

  const sendReport = async () => {
    if (!gameId) return;
    setReportState("sending");
    try {
      await api.reportGameIssue(gameId, { source: "player", kind: reportReason, details: reportDetails.trim() });
      setReportState("sent");
    } catch (e) {
      setReportError(e instanceof Error ? e.message : "Could not send the report");
      setReportState("error");
    }
  };

  const play = () => {
    setStarted(true);
    startPlay();
    onPlay?.();
  };

  const share = () => {
    if (navigator.share) {
      navigator.share({ title: game.title, url: window.location.href }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(window.location.href).then(() => setCopied(true)).catch(() => {});
    }
  };

  // Simulated loading progress
  useEffect(() => {
    if (!started) return;
    if (loaded) {
      setProgress(100);
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }
    progressRef.current = 0;
    setProgress(0);
    intervalRef.current = setInterval(() => {
      const next = Math.min(93, progressRef.current + Math.random() * 9 + 1);
      progressRef.current = next;
      setProgress(Math.floor(next));
    }, 180);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [started, loaded, game.embedUrl, reloadKey]);

  // Many games read their frame's size once while starting up. If the player box
  // was still settling then (the page layout finishing, an ad column appearing),
  // the game misses that change and stays small in the top-left corner. Once it
  // has loaded, briefly make the frame 1px narrower and back: that fires a resize
  // inside the game, so it fits itself to the real box. Done twice, for games that
  // only start listening for resizes a little after their load event.
  const [nudge, setNudge] = useState(false);
  useEffect(() => {
    if (!loaded || error || loadFailed) return;
    let raf = 0;
    const timers = [300, 1500].map((ms) =>
      setTimeout(() => {
        setNudge(true);
        raf = requestAnimationFrame(() => { raf = requestAnimationFrame(() => setNudge(false)); });
      }, ms),
    );
    return () => { timers.forEach(clearTimeout); cancelAnimationFrame(raf); setNudge(false); };
  }, [loaded, error, loadFailed, reloadKey]);

  // Detect CSP frame-ancestors blocking
  useEffect(() => {
    const handler = (e: SecurityPolicyViolationEvent) => {
      if (
        e.violatedDirective?.includes("frame-ancestors") ||
        e.blockedURI === game.embedUrl
      ) {
        setError(true);
        setLoaded(true);
      }
    };
    document.addEventListener("securitypolicyviolation", handler);
    return () => document.removeEventListener("securitypolicyviolation", handler);
  }, [game.embedUrl]);

  const BORDER = "1px solid rgba(255,255,255,0.08)";

  const aspectRatio = game.embedWidth && game.embedHeight
    ? `${game.embedWidth} / ${game.embedHeight}`
    : "16 / 9";
  const ratio = game.embedWidth && game.embedHeight ? game.embedWidth / game.embedHeight : 16 / 9;
  // Fit the game on screen at any size: as wide as the column, but never taller than
  // the screen (minus the navbar and the player's bar: --bars), so tall/portrait games don't run off the
  // bottom; the space left at the sides shows the player's dark background.
  const fitWidth = `min(100%, calc((100dvh - var(--bars)) * ${ratio.toFixed(4)}))`;

  return (
    <div className="flex flex-col [--bars:8.5rem] lg:[--bars:11.5rem]">
      {/* ── Connected block: iframe + info bar ─────────────── */}
      <div
        ref={containerRef}
        className="flex flex-col w-full"
        style={
          forceLandscape
            ? {
                position: "fixed",
                top: 0,
                left: "100%",
                width: "100vh",
                height: "100vw",
                transformOrigin: "top left",
                transform: "rotate(90deg)",
                overflow: "hidden",
                borderRadius: 0,
                margin: 0,
                maxWidth: "none",
                zIndex: 2147483647,
              }
            : { borderRadius: 16, overflow: "hidden", border: "1px solid rgba(255,255,255,0.08)", background: "rgba(7,0,22,1)" }
        }
      >

        <div className="relative w-full" style={fullscreen ? { flex: 1 } : undefined}>
        {/* Before playing: the game's picture and "Play Now", over a blurred copy of the picture */}
        {!started && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 lg:gap-4 overflow-hidden">
            <Image src={game.thumbnail} alt="" fill unoptimized className="object-cover scale-125 blur-2xl" />
            <div className="absolute inset-0 bg-gradient-to-b from-[rgba(58,28,120,0.45)] to-[rgba(22,0,66,0.9)]" />
            <div className="relative h-[48%] aspect-square rounded-2xl lg:rounded-3xl overflow-hidden shadow-2xl">
              <Image src={game.thumbnail} alt={game.title} fill unoptimized className="object-cover" />
            </div>
            <button
              type="button"
              onClick={play}
              className="relative w-[min(80%,24rem)] h-11 sm:h-14 lg:h-16 rounded-full bg-[#ff9800] text-[#160042] text-lg lg:text-2xl font-black hover:brightness-110 transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              Play Now
            </button>
            {hottest && <p className="relative hidden sm:block text-base lg:text-lg font-semibold text-white/85">🔥 The hottest game right now</p>}
          </div>
        )}
        {/* iFrame area */}
        <div
          className="relative w-full"
          style={
            fullscreen
              ? { background: "rgba(7,0,22,1)", position: "absolute", inset: 0 }
              : { background: "rgba(7,0,22,1)", aspectRatio, width: fitWidth, marginInline: "auto" }
          }
        >
          {/* Floating exit control — bars are hidden while in fullscreen */}
          {fullscreen && (
            <button
              onClick={toggleFullscreen}
              title="Exit fullscreen"
              className="absolute top-3 right-3 z-20 flex items-center justify-center w-9 h-9 rounded-full cursor-pointer transition-colors"
              style={{ background: "rgba(0,0,0,0.5)", color: "#f1f5f9" }}
              onMouseEnter={e => (e.currentTarget.style.background = "rgba(0,0,0,0.75)")}
              onMouseLeave={e => (e.currentTarget.style.background = "rgba(0,0,0,0.5)")}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M9 9V4.5M9 9H4.5M9 9L3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5m0-4.5l5.25 5.25" />
              </svg>
            </button>
          )}

          {/* Loading spinner */}
          {started && !loaded && (
            <div
              className="absolute inset-0 flex flex-col items-center justify-center gap-4 z-10"
              style={{ background: "rgba(7,0,22,1)" }}
            >
              <div
                className="w-12 h-12 rounded-full border-4 animate-spin"
                style={{ borderColor: "rgba(255,255,255,0.08)", borderTopColor: "#ff9800" }}
              />
              <p className="text-sm font-medium" style={{ color: "#94a3b8" }}>
                Loading {game.title}...
              </p>
              <div className="w-40 sm:w-56 h-1.5 rounded-full overflow-hidden bg-white/10">
                <div className="h-full rounded-full bg-[#ff9800] transition-all duration-300" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          {/* Load failure: the game never loaded, or its files are missing */}
          {loadFailed && !error && (
            <div
              className="absolute inset-0 flex flex-col items-center justify-center gap-3 z-10 px-6 text-center overflow-y-auto"
              style={{ background: "rgba(7,0,22,1)" }}
            >
              <span className="text-4xl">⚠️</span>
              <p className="text-base font-semibold" style={{ color: "#f1f5f9" }}>
                This game failed to load
              </p>
              <p className="text-sm max-w-xs" style={{ color: "#94a3b8" }}>
                It may be a temporary problem. Try again, or let us know so we can fix it.
              </p>
              <div className="flex gap-2 flex-wrap justify-center">
                <button onClick={retry} className="px-5 py-2 rounded-full font-semibold text-sm text-white btn-primary cursor-pointer">
                  Try again
                </button>
                <button
                  onClick={() => openReport("Game doesn't load")}
                  className="px-5 py-2 rounded-full font-semibold text-sm cursor-pointer"
                  style={{ color: "#f1f5f9", border: "1px solid rgba(255,255,255,0.2)" }}
                >
                  Report a problem
                </button>
              </div>
            </div>
          )}

          {/* Error state */}
          {error && (
            <div
              className="absolute inset-0 flex flex-col items-center justify-center gap-4 z-10"
              style={{ background: "rgba(7,0,22,1)" }}
            >
              <span className="text-5xl">🚫</span>
              <p className="text-base font-semibold" style={{ color: "#f1f5f9" }}>
                This game cannot be embedded
              </p>
              <p className="text-sm text-center max-w-xs" style={{ color: "#94a3b8" }}>
                The game host does not allow iFrame embedding. Play it directly on the original site.
              </p>
              <a
                href={game.embedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 px-6 py-2.5 rounded-full font-semibold text-sm text-white btn-primary"
              >
                Play on Website →
              </a>
            </div>
          )}

          {started && <iframe
            key={reloadKey}
            ref={iframeRef}
            src={iframeSrc}
            title={game.title}
            className="game-iframe"
            allow="autoplay; gamepad"
            onLoad={handleIframeLoad}
            onError={() => { setError(true); setLoaded(true); }}
            style={{
              opacity: loaded && !error && !loadFailed ? 1 : 0,
              position: "absolute",
              inset: 0,
              width: nudge ? "calc(100% - 1px)" : "100%",
              height: "100%",
            }}
            sandbox="allow-scripts allow-same-origin allow-forms allow-pointer-lock allow-popups"
          />}
        </div>
        </div>

        {/* Info bar — bottom section of the block. On phones the buttons get their own line. */}
        {!fullscreen && (
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-x-3 gap-y-2 p-2.5 sm:px-3 bg-[rgba(58,28,120,0.55)]">
            <div className="flex items-center gap-3 min-w-0 w-full sm:w-auto sm:flex-1">
              <div className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-xl overflow-hidden shrink-0">
                <Image src={game.thumbnail} alt="" fill unoptimized className="object-cover" />
              </div>
              <div className="min-w-0">
                <h1 className="font-extrabold text-base lg:text-lg text-white leading-tight truncate">{game.title}</h1>
                <p className="text-sm font-medium text-white/60 capitalize truncate">{game.category}</p>
              </div>
            </div>
            <div className="flex items-center justify-between sm:justify-end gap-1.5 w-full sm:w-auto shrink-0">
              {game._id && (
                <div className="h-10 sm:h-12 px-4 flex items-center gap-4 rounded-full bg-white/10">
                  <LikeDislikeButtons gameId={game._id} initialLikes={game.likes ?? 0} initialDislikes={game.dislikes ?? 0} />
                </div>
              )}
              <button type="button" title="Report a problem" aria-label="Report a problem" onClick={() => openReport()} className={`${ROUND} w-10 sm:w-12`}>
                <Icon icon="lucide:flag" className="w-5 h-5" aria-hidden />
              </button>
              {game._id && <FavoriteButton gameId={game._id} />}
              <button type="button" title="Share" aria-label="Share" onClick={share} className={`${ROUND} w-10 sm:w-12 xl:w-auto xl:px-5`}>
                <Icon icon={copied ? "lucide:check" : "lucide:send"} className="w-5 h-5" aria-hidden />
                <span className="hidden xl:inline text-sm font-bold" role="status">{copied ? "Link copied" : "Share"}</span>
              </button>
              <button type="button" title="Fullscreen" aria-label="Fullscreen" onClick={toggleFullscreen} className={`${ROUND} w-10 sm:w-12 xl:w-auto xl:px-5`}>
                <Icon icon="lucide:maximize" className="w-5 h-5" aria-hidden />
                <span className="hidden xl:inline text-sm font-bold">Fullscreen</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Report a problem */}
      {reportOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          style={{ background: "rgba(0,0,0,0.6)" }}
          onClick={() => setReportOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Report a problem"
            className="w-full max-w-sm rounded-2xl p-5 space-y-3 max-h-[90vh] overflow-y-auto"
            style={{ background: "rgba(20,9,2,0.98)", border: BORDER }}
            onClick={(e) => e.stopPropagation()}
          >
            {reportState === "sent" ? (
              <>
                <p className="text-base font-bold text-white">Thanks for letting us know</p>
                <p className="text-sm" style={{ color: "#94a3b8" }}>Our team will look into the problem with {game.title}.</p>
                <div className="flex justify-end">
                  <button onClick={() => setReportOpen(false)} className="px-5 py-2 rounded-full font-semibold text-sm text-white btn-primary cursor-pointer">Close</button>
                </div>
              </>
            ) : (
              <>
                <p className="text-base font-bold text-white">Report a problem</p>
                <p className="text-xs" style={{ color: "#94a3b8" }}>What went wrong with {game.title}?</p>
                <div className="space-y-1.5">
                  {PLAYER_REPORT_REASONS.map((r) => (
                    <label key={r} className="flex items-center gap-2.5 text-sm cursor-pointer rounded-lg px-3 py-2" style={{ background: "rgba(255,255,255,0.04)", color: "#e2e8f0" }}>
                      <input type="radio" name="report-reason" checked={reportReason === r} onChange={() => setReportReason(r)} className="accent-orange-500" />
                      {r}
                    </label>
                  ))}
                </div>
                <textarea
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value.slice(0, 500))}
                  rows={3}
                  placeholder="Anything else? (optional)"
                  className="w-full px-3 py-2 rounded-xl text-sm outline-none resize-none"
                  style={{ background: "rgba(255,255,255,0.06)", color: "#f1f5f9", border: BORDER }}
                />
                {reportState === "error" && <p className="text-xs" style={{ color: "#f87171" }}>{reportError}</p>}
                <div className="flex justify-end gap-2">
                  <button onClick={() => setReportOpen(false)} className="px-4 py-2 rounded-full font-semibold text-sm cursor-pointer" style={{ color: "#94a3b8" }}>Cancel</button>
                  <button
                    onClick={sendReport}
                    disabled={reportState === "sending" || !gameId}
                    className="px-5 py-2 rounded-full font-semibold text-sm text-white btn-primary cursor-pointer disabled:opacity-60"
                  >
                    {reportState === "sending" ? "Sending…" : "Send report"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
