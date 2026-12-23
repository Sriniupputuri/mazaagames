"use client";

import { useEffect, useRef } from "react";
import { api } from "@mazaa/shared/lib/api";

const AD_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/** The made-up IDs used until real ad units are created ("0000000001"...), or none. */
const isPlaceholderSlot = (slot: string) => !slot || /^0+\d$/.test(slot);

interface AdSlotProps {
  /** AdSense ad slot ID from your AdSense dashboard */
  slot: string;
  width?: number | string;
  height?: number | string;
  /** AdSense format, e.g. "auto" (responsive). "" for a fixed-size unit of width × height. */
  format?: string;
  className?: string;
  /** Size label shown on the placeholder box, e.g. "728 × 90" */
  placeholderLabel?: string;
  /** The game whose page this is: its ads are counted, to work out what the game earned */
  gameId?: string;
}

export default function AdSlot({
  slot,
  width = "100%",
  height,
  format = "auto",
  className = "",
  placeholderLabel,
  gameId,
}: AdSlotProps) {
  const pushed = useRef(false);
  const insRef = useRef<HTMLModElement>(null);
  // Real ad units only: the placeholder IDs ("0000000001"...) are not AdSense units,
  // so for those the box just shows the placeholder and never calls AdSense.
  const live = !!AD_CLIENT && !isPlaceholderSlot(slot);

  useEffect(() => {
    const ins = insRef.current;
    if (!live || !ins || pushed.current) return;
    // AdSense picks the ad size from the slot's width at push time. Pushing while it
    // is 0 wide (not laid out yet, or hidden) fails with "No slot size for
    // availableWidth=0", so wait until it actually has a width.
    const tryPush = () => {
      if (pushed.current || ins.offsetWidth === 0) return false;
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
        pushed.current = true;
      } catch {
        // AdSense script not ready yet — safe to ignore
      }
      return true;
    };
    if (tryPush()) return;
    const ro = new ResizeObserver(() => { if (tryPush()) ro.disconnect(); });
    ro.observe(ins);
    return () => ro.disconnect();
  }, [live]);

  // Counts the ad once, when AdSense has filled the slot and half of it was on screen for a second
  useEffect(() => {
    const ins = insRef.current;
    if (!live || !ins || !gameId) return;
    let visible = false;
    let looks = 0;
    const io = new IntersectionObserver(([e]) => { visible = e.intersectionRatio >= 0.5; }, { threshold: [0, 0.5] });
    io.observe(ins);
    const stop = () => { io.disconnect(); clearInterval(timer); };
    const timer = setInterval(() => {
      if (ins.dataset.adStatus === "unfilled") { stop(); return; }
      looks = visible && !document.hidden && ins.dataset.adStatus === "filled" ? looks + 1 : 0;
      if (looks > 2) { api.adSeen(gameId); stop(); }
    }, 500);
    return stop;
  }, [live, gameId]);

  // Colored container is always visible — it stays as the backdrop until a
  // real ad fills the slot (AdSense renders its iframe on top when filled).
  return (
    <div
      className={`rounded-xl overflow-hidden flex items-center justify-center select-none ${className}`}
      style={{
        width,
        // Responsive units: rem, so the box keeps up when the page is zoomed far out (see globals.css).
        // Fixed-size units must stay exactly width × height px.
        height: format && typeof height === "number" ? `${height / 16}rem` : height,
        background: "linear-gradient(145deg,#c8ecec 0%,#addede 100%)",
      }}
    >
      {live ? (
        <ins
          ref={insRef}
          className="adsbygoogle"
          // format "" = a fixed-size unit: AdSense reads its size from this element
          style={format ? { display: "block", width: "100%", height: "100%" } : { display: "inline-block", width, height }}
          data-ad-client={AD_CLIENT}
          data-ad-slot={slot}
          {...(format ? { "data-ad-format": format, "data-full-width-responsive": "true" } : {})}
        />
      ) : (
        <div className="text-center">
          <p className="font-bold text-2xl" style={{ color: "rgba(0,100,100,0.18)" }}>
            AD
          </p>
          {placeholderLabel && (
            <p className="text-xs font-semibold" style={{ color: "rgba(0,100,100,0.14)" }}>
              {placeholderLabel}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
