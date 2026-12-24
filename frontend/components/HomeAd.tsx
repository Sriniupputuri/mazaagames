"use client";

import { useEffect, useState } from "react";
import AdSlot, { hasAd } from "@/components/AdSlot";

/** A box on the screen, in CSS pixels from the top-left of the viewport. */
export interface ScreenRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Screens this wide or wider get the corner box; narrower ones get the top banner. */
const CORNER_MIN_WIDTH = 1024;
const LABEL_H = 16; // the "Advertisement" line under the ad
const EDGE = 16;

// Real ad unit IDs come from the AdSense dashboard (Ads → By ad unit → Display ads).
// Until they are set, there is no ad and the bubbles use its space.
const CORNER_SLOT = process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME_CORNER;
const BANNER_SLOT = process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME_BANNER;

/**
 * Where the home page ad sits for a viewport this wide: a 300×250 box in the
 * top-right corner on desktop, or a 320×50 banner centred at the top on
 * phones and tablets. Includes the label. The bubble field keeps clear of it.
 * Null when that place has no ad unit yet.
 */
export function homeAdRect(vw: number): ScreenRect | null {
  if (!hasAd(vw >= CORNER_MIN_WIDTH ? CORNER_SLOT : BANNER_SLOT)) return null;
  if (vw >= CORNER_MIN_WIDTH) {
    return { x: vw - EDGE - 300, y: EDGE, w: 300, h: 250 + LABEL_H };
  }
  const w = Math.min(320, vw - 16);
  return { x: (vw - w) / 2, y: 8, w, h: 50 + LABEL_H };
}

/** The home page ad: fixed on screen, over the bubbles, which move out of its way. */
export default function HomeAd() {
  const [vw, setVw] = useState(0);

  useEffect(() => {
    const update = () => setVw(document.documentElement.clientWidth);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  if (!vw) return null;
  const corner = vw >= CORNER_MIN_WIDTH;
  const r = homeAdRect(vw);
  if (!r) return null;

  return (
    <aside
      aria-label="Advertisement"
      className="home-ad fixed flex flex-col items-center"
      style={{ left: r.x, top: r.y, width: r.w }}
    >
      {/* key: a fresh ad unit when switching between the box and the banner */}
      <AdSlot
        key={corner ? "corner" : "banner"}
        slot={corner ? CORNER_SLOT : BANNER_SLOT}
        width={r.w}
        height={r.h - LABEL_H}
        format=""
      />
      <p className="home-ad-label">Advertisement</p>
    </aside>
  );
}
