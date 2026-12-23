import { useCallback, useEffect, useRef } from "react";
import { api } from "@mazaa/shared/lib/api";

const SEND_EVERY_MS = 30_000;

/**
 * Counts a play and how long it lasts, for the developer's statistics. Time only counts while
 * `running` (the game is loaded) and the tab is visible. Returns the function that starts the play.
 */
export default function usePlayTime(gameId: string | undefined, running: boolean) {
  const play = useRef<Promise<string | null> | null>(null);

  const start = useCallback(() => {
    if (!gameId || play.current) return;
    play.current = api.startPlay(gameId).then((r) => r.play).catch(() => null);
  }, [gameId]);

  useEffect(() => {
    if (!running) return;
    let id: string | null = null;
    let ended = false;
    let from = document.hidden ? null : performance.now(); // null while the tab is hidden
    let unsent = 0;

    const send = () => {
      const now = performance.now();
      if (from !== null) { unsent += now - from; from = now; }
      const seconds = Math.floor(unsent / 1000);
      if (!id || seconds < 1) return;
      if (api.sendPlayTime(id, seconds)) unsent -= seconds * 1000;
    };
    play.current?.then((p) => { id = p; if (ended) send(); });

    const onVisibility = () => {
      if (document.hidden) { send(); from = null; }
      else from ??= performance.now();
    };
    const timer = setInterval(send, SEND_EVERY_MS);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", send);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", send);
      send();
      from = null;
      ended = true;
    };
  }, [running]);

  return start;
}
