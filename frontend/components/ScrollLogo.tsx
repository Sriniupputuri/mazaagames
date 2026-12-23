"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";

/*
 * The full "Mazaa Games" logo, centred at the top of the page. As the page scrolls
 * it shrinks, slides to the top-left corner and crops down to its "M", then hands
 * over to the standalone M logo, which stays there as a link home.
 *
 * Both logos are position: fixed and driven straight from the scroll position, so
 * scrolling back up plays it in reverse. The standalone M is always drawn exactly
 * on top of the full logo's M, so the crossfade between them doesn't jump.
 * Pages that use this give their <main> extra top padding (pt-40 md:pt-60) for the big logo.
 */

/** Scroll distance (px) over which the logo goes from full to M. */
const DISTANCE = 450;

/** Where the M sits inside each GIF, as fractions of the image (measured from the files). */
const FULL = { ratio: 3, mX: 0.0533, mY: 0.194, mW: 0.2473, mH: 0.658 }; // 1500x500
const MARK = { mX: 0.1, mY: 0.176, mW: 0.799 };                          // 800x800

/** Crop that keeps the M and its three marks but not the "a" (percent of the full logo). */
const CROP_TOP = 31.5;  // right edge above the step: the marks
const CROP_BOTTOM = 27; // right edge below the step: the M's right leg
const CROP_STEP = 42;   // height of the step


type Geo = { w0: number; x0: number; y0: number; endX: number; endY: number; endH: number };

function measure(): Geo {
  const vw = window.innerWidth;
  const md = vw >= 768;
  // 1 normally; more once the page stops shrinking on zoom-out (see globals.css)
  const k = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
  const w0 = Math.min(520 * k, vw * 0.72);
  // The small M lines up with the close button on the other side (top-5 right-5 / md:top-6 right-8)
  return { w0, x0: (vw - w0) / 2, y0: (md ? 32 : 24) * k, endX: (md ? 28 : 16) * k, endY: (md ? 14 : 16) * k, endH: (md ? 64 : 52) * k };
}

const ease = (t: number) => 1 - Math.pow(1 - t, 3);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const range = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));

export default function ScrollLogo() {
  const fullRef = useRef<HTMLAnchorElement>(null);
  const markRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    let geo = measure();
    let frame = 0;

    const paint = () => {
      frame = 0;
      const full = fullRef.current;
      const mark = markRef.current;
      if (!full || !mark) return;

      const p = ease(range(window.scrollY, 0, DISTANCE));

      // Full logo: start centred at full size; end with its M (endH tall) at (endX, endY)
      const wEnd = (geo.endH * FULL.ratio) / FULL.mH;
      const w = lerp(geo.w0, wEnd, p);
      const xEnd = geo.endX - FULL.mX * wEnd;
      const yEnd = geo.endY - (FULL.mY * wEnd) / FULL.ratio;
      const x = lerp(geo.x0, xEnd, p);
      const y = lerp(geo.y0, yEnd, p);

      const c = range(p, 0.2, 0.8);
      const top = lerp(100, CROP_TOP, c);
      const bottom = lerp(100, CROP_BOTTOM, c);
      const fade = range(p, 0.75, 1);

      full.style.visibility = "visible";
      full.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${w / geo.w0})`;
      full.style.clipPath = `polygon(0 0, ${top}% 0, ${top}% ${CROP_STEP}%, ${bottom}% ${CROP_STEP}%, ${bottom}% 100%, 0 100%)`;
      full.style.opacity = String(1 - fade);
      full.style.pointerEvents = fade < 0.5 ? "auto" : "none";

      // Standalone M: sized and placed so its M covers the full logo's M exactly
      const size = (FULL.mW * w) / MARK.mW;
      const mLeft = x + FULL.mX * w;
      const mTop = y + (FULL.mY * w) / FULL.ratio;
      mark.style.transform = `translate3d(${mLeft - MARK.mX * size}px, ${mTop - MARK.mY * size}px, 0) scale(${size / 100})`;
      mark.style.opacity = String(fade);
      mark.style.pointerEvents = fade >= 0.5 ? "auto" : "none";
      mark.tabIndex = fade >= 0.5 ? 0 : -1;
      full.tabIndex = fade >= 0.5 ? -1 : 0;
    };

    const schedule = () => { if (!frame) frame = requestAnimationFrame(paint); };
    const onResize = () => { geo = measure(); schedule(); };

    paint();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <>
      <Link
        ref={fullRef}
        href="/"
        aria-label="Mazaa Games home"
        className="fixed left-0 top-0 z-20 block origin-top-left will-change-transform"
        style={{ width: "min(32.5rem, 72vw)", visibility: "hidden" }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/mazaa-games-full-logo.webp"
          alt="Mazaa Games"
          width={1500}
          height={500}
          fetchPriority="high"
          className="w-full h-auto select-none"
          draggable={false}
        />
      </Link>

      {/* 100px box, scaled by transform so it can track the full logo smoothly */}
      <Link
        ref={markRef}
        href="/"
        aria-label="Mazaa Games home"
        tabIndex={-1}
        className="fixed left-0 top-0 z-20 block w-[100px] h-[100px] origin-top-left will-change-transform"
        style={{ opacity: 0, pointerEvents: "none" }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/mazaa-games-logo.webp"
          alt=""
          width={800}
          height={800}
          className="w-full h-full select-none"
          draggable={false}
        />
      </Link>
    </>
  );
}
