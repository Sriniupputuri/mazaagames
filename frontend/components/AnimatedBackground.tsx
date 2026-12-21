"use client";

import { useEffect, useRef } from "react";
import FacetBackground from "@/components/FacetBackground";

// Each wrapper div is moved by JS (scroll parallax).
// The inner blob div has a CSS drift animation — they don't conflict.
export default function AnimatedBackground() {
  const w1 = useRef<HTMLDivElement>(null);
  const w2 = useRef<HTMLDivElement>(null);
  const w3 = useRef<HTMLDivElement>(null);
  const w4 = useRef<HTMLDivElement>(null);
  const w5 = useRef<HTMLDivElement>(null);
  const w6 = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // factor > 0: blob drifts up as you scroll down (classic parallax depth)
    // factor < 0: blob drifts down as you scroll down (foreground pop effect)
    const layers = [
      { ref: w1, factor: 0.14 },
      { ref: w2, factor: -0.08 },
      { ref: w3, factor: 0.06 },
      { ref: w4, factor: 0.19 },
      { ref: w5, factor: -0.11 },
      { ref: w6, factor: 0.09 },
    ];

    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = window.scrollY;
        layers.forEach(({ ref, factor }) => {
          if (ref.current) {
            ref.current.style.transform = `translateY(${y * factor}px)`;
          }
        });
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      aria-hidden
      style={{
        position: "fixed", inset: 0, zIndex: -1,
        overflow: "hidden", pointerEvents: "none",
      }}
    >
      {/* ── Faceted low-poly base (the logo's deep purple); the blobs add soft orange / pink glows ── */}
      <FacetBackground night />

      {/* ── Blob 1 — top-left, soft peach ── */}
      <div ref={w1} className="blob-wrap" style={{ top: -240, left: -180 }}>
        <div className="blob-inner" style={{
          width: 720, height: 720,
          background: "radial-gradient(circle at 40% 40%, rgba(255,167,38,0.12) 0%, rgba(255,204,128,0.06) 50%, transparent 72%)",
          animationDuration: "22s", animationDelay: "0s",
        }} />
      </div>

      {/* ── Blob 2 — top-right, warm amber ── */}
      <div ref={w2} className="blob-wrap" style={{ top: -180, right: -220 }}>
        <div className="blob-inner" style={{
          width: 600, height: 600,
          background: "radial-gradient(circle at 60% 35%, rgba(255,41,117,0.10) 0%, rgba(255,204,128,0.05) 50%, transparent 70%)",
          animationDuration: "17s", animationDelay: "-6s",
        }} />
      </div>

      {/* ── Blob 3 — center-left, light orange ── */}
      <div ref={w3} className="blob-wrap" style={{ top: "38%", left: "-5%" }}>
        <div className="blob-inner" style={{
          width: 560, height: 560,
          background: "radial-gradient(circle at 50% 50%, rgba(255,152,0,0.09) 0%, rgba(255,167,38,0.04) 50%, transparent 70%)",
          animationDuration: "28s", animationDelay: "-11s",
        }} />
      </div>

      {/* ── Blob 4 — center-right, soft coral ── */}
      <div ref={w4} className="blob-wrap" style={{ top: "42%", right: "-8%" }}>
        <div className="blob-inner" style={{
          width: 520, height: 520,
          background: "radial-gradient(circle at 55% 45%, rgba(255,204,128,0.11) 0%, rgba(255,167,38,0.05) 50%, transparent 70%)",
          animationDuration: "19s", animationDelay: "-4s",
        }} />
      </div>

      {/* ── Blob 5 — bottom-left, pale gold ── */}
      <div ref={w5} className="blob-wrap" style={{ bottom: -260, left: -140 }}>
        <div className="blob-inner" style={{
          width: 700, height: 700,
          background: "radial-gradient(circle at 40% 60%, rgba(255,41,117,0.08) 0%, rgba(255,204,128,0.04) 48%, transparent 70%)",
          animationDuration: "24s", animationDelay: "-15s",
        }} />
      </div>

      {/* ── Blob 6 — bottom-right, warm peach ── */}
      <div ref={w6} className="blob-wrap" style={{ bottom: -160, right: -160 }}>
        <div className="blob-inner" style={{
          width: 580, height: 580,
          background: "radial-gradient(circle at 55% 55%, rgba(255,152,0,0.10) 0%, rgba(255,204,128,0.05) 50%, transparent 70%)",
          animationDuration: "20s", animationDelay: "-8s",
        }} />
      </div>
    </div>
  );
}
