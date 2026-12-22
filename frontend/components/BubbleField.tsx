"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { animate, useReducedMotion } from "motion/react";
import { Game } from "@mazaa/shared/types";
import BubbleActions from "@/components/BubbleActions";
import type { CategoryFilter } from "@/components/CategorySection";
import type { ScreenRect } from "@/components/HomeAd";

interface BubbleFieldProps {
  games: Game[];
  loading?: boolean;
  /** Called with the search text from the Search bubble. */
  onSearch?: (q: string) => void;
  onGenre?: (filter: CategoryFilter | null, label: string) => void;
  /** Minimum field height, in screen heights. The field grows past this for big catalogs. */
  minScreens?: number;
  /** A fixed box on screen (e.g. an ad) for the viewport width given. Bubbles are laid
   *  out around it and shrink out of its way as they scroll past, like near the counter. */
  keepClear?: (vw: number) => ScreenRect | null;
}

/** How far a circle's centre is from a box's nearest edge (0 if inside it). */
const distToRect = (x: number, y: number, r: ScreenRect) => {
  const dx = Math.max(r.x - x, 0, x - (r.x + r.w));
  const dy = Math.max(r.y - y, 0, y - (r.y + r.h));
  return Math.hypot(dx, dy);
};

interface Bubble {
  game: Game;
  x: number;
  y: number;
  r: number;
  /** 0..1 — how strongly this bubble reacts to scrolling (small bubbles float more). */
  depth: number;
  /** -1..1 — which way this bubble sways sideways while scrolling. */
  sway: number;
  /** Idle bob animation timing, so bubbles don't bob in sync. */
  delay: number;
  duration: number;
}

// Small deterministic PRNG so the layout is stable between renders.
// (Kept free of bitwise ops: a mulberry32 version hung the Turbopack dev compiler.)
function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s += 1;
    const x = Math.sin(s * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  };
}

// Motion budget, in px. Bubbles must never touch, so the space kept between
// any two of them covers every way they can move toward each other:
// both bobbing toward each other, plus one growing on hover (BOB_PX must match
// the bubbleFloat keyframes in globals.css).
const BOB_PX = 3;
const HOVER_GROW_PX = 5;
/** How much the hovered bubble grows. It's lifted above the blur layer, so a slight overlap with blurred neighbours is fine. */
const HOVER_SCALE = 1.12;
const CLEARANCE = 2 * BOB_PX + HOVER_GROW_PX + 2;
/** Furthest a bubble drifts from its home spot while scrolling. */
const MAX_OFFSET = 40;
/** Width of the dial ring around the logo bubble (holds the Profile / Search buttons). */
/** The logo's three pink "excitement" marks (copied from public/brand/mazaa-games-logo.svg,
 *  in that file's own coordinates), shown over a bubble's top-right on hover. */
const SPARK_OUTLINES = [
  "M 291.99 187.85 C 290.43 187.62 287.83 187.07 287.76 186.96 C 287.71 186.89 286.72 186.35 285.56 185.77 C 278.16 182.07 276.79 179.63 270.14 158.40 C 269.45 156.21 268.50 153.25 268.02 151.82 C 266.38 146.91 263.09 136.02 262.37 133.11 C 260.62 126.08 261.21 119.45 263.99 115.09 C 268.05 108.71 273.24 105.27 282.81 102.62 C 286.59 101.57 295.07 101.18 298.91 101.87 C 300.93 102.23 303.98 102.95 304.56 103.19 C 304.75 103.26 305.59 103.59 306.44 103.92 C 318.16 108.38 323.29 117.86 321.13 131.03 C 320.75 133.37 319.31 141.87 318.52 146.46 C 318.12 148.78 317.69 151.30 317.57 152.06 C 317.45 152.82 317.23 154.17 317.09 155.07 C 316.94 155.96 316.72 157.28 316.60 157.99 C 316.48 158.71 316.33 159.66 316.27 160.10 C 316.14 161.16 315.53 164.63 314.64 169.28 C 312.92 178.31 310.25 182.21 303.23 185.97 C 302.50 186.36 301.89 186.74 301.89 186.82 C 301.89 186.89 301.55 186.99 301.12 187.05 C 300.70 187.11 299.42 187.34 298.28 187.56 C 296.34 187.93 293.42 188.07 291.99 187.85 Z",
  "M 332.35 192.41 C 332.17 192.36 331.31 192.15 330.44 191.93 C 320.21 189.37 315.30 179.03 319.47 168.79 C 319.74 168.12 320.53 166.40 321.22 164.98 C 321.91 163.55 322.90 161.46 323.42 160.35 C 323.94 159.23 324.95 157.18 325.66 155.80 C 326.37 154.41 327.49 152.19 328.15 150.85 C 330.26 146.60 331.47 144.23 332.63 142.16 C 332.85 141.75 333.67 140.18 334.46 138.66 C 335.24 137.15 336.00 135.68 336.16 135.42 C 336.32 135.15 336.66 134.53 336.93 134.04 C 341.81 125.06 346.26 120.73 352.97 118.47 C 356.66 117.23 356.66 117.23 361.01 117.23 C 368.50 117.22 373.33 118.95 380.36 124.16 C 390.54 131.68 392.87 142.95 386.33 152.90 C 384.83 155.18 382.87 157.12 372.17 166.89 C 370.72 168.21 369.48 169.43 369.40 169.60 C 369.32 169.77 368.63 170.38 367.86 170.95 C 366.07 172.29 362.98 174.95 360.10 177.64 C 356.32 181.16 351.21 185.71 348.75 187.74 C 348.30 188.11 347.83 188.59 347.72 188.81 C 347.56 189.11 347.41 189.19 347.11 189.13 C 346.85 189.08 346.35 189.28 345.60 189.72 C 342.23 191.72 335.27 193.13 332.35 192.41 Z",
  "M 360.53 208.47 C 354.95 207.57 350.85 204.50 348.22 199.25 C 346.66 196.13 346.43 190.85 347.77 188.77 C 347.97 188.45 348.19 188.01 348.26 187.79 C 349.20 184.78 353.46 180.66 360.23 176.23 C 363.30 174.22 366.08 172.30 367.85 170.98 C 368.69 170.35 369.67 169.71 370.03 169.54 C 370.39 169.38 371.41 168.77 372.30 168.18 C 378.56 164.07 385.61 161.83 390.43 162.44 C 403.83 164.11 412.59 176.88 408.66 189.01 C 406.61 195.33 401.89 199.03 392.49 201.67 C 388.34 202.84 379.52 205.01 372.95 206.49 C 371.39 206.84 369.40 207.33 368.08 207.70 C 365.69 208.35 362.08 208.73 360.53 208.47 Z",
];
const SPARK_FILLS = [
  "M 292.15 180.00 C 285.42 178.93 283.56 175.59 276.39 151.71 C 275.78 149.69 275.06 147.36 274.78 146.54 C 272.84 140.76 269.90 130.24 269.56 127.89 C 268.33 119.32 273.81 112.86 284.52 110.25 C 299.91 106.50 313.59 113.21 313.59 124.50 C 313.59 125.79 312.33 135.70 312.05 136.63 C 312.01 136.77 311.87 137.57 311.74 138.42 C 311.27 141.50 310.57 145.52 310.25 147.06 C 310.05 148.00 309.82 149.40 309.19 153.69 C 309.11 154.27 308.89 155.51 308.71 156.45 C 308.20 159.15 307.92 160.65 307.67 162.13 C 306.01 172.08 305.33 174.35 303.43 176.41 C 300.89 179.15 296.19 180.64 292.15 180.00 Z",
  "M 332.92 184.94 C 328.49 183.78 326.03 180.62 326.04 176.10 C 326.04 172.99 326.35 172.17 331.87 161.08 C 335.07 154.63 336.29 152.26 338.72 147.68 C 339.22 146.74 340.26 144.77 341.04 143.29 C 343.26 139.07 343.46 138.70 345.66 134.97 C 348.02 130.98 348.77 130.08 351.34 128.15 C 363.08 119.36 385.39 131.30 381.75 144.41 C 380.69 148.21 378.14 151.26 370.60 157.74 C 369.84 158.40 368.56 159.53 367.75 160.27 C 366.95 161.00 365.45 162.36 364.42 163.28 C 363.40 164.20 362.08 165.41 361.50 165.96 C 360.92 166.52 359.79 167.54 358.98 168.23 C 358.18 168.92 356.97 170.01 356.30 170.64 C 355.63 171.28 354.47 172.34 353.72 173.01 C 352.98 173.68 351.77 174.79 351.05 175.46 C 350.32 176.14 349.14 177.20 348.43 177.81 C 347.71 178.43 346.52 179.47 345.77 180.13 C 342.37 183.13 340.44 184.20 337.22 184.88 C 335.50 185.25 334.15 185.26 332.92 184.94 Z",
  "M 361.04 200.79 C 357.33 200.23 354.30 196.09 354.97 192.48 C 355.54 189.41 357.44 187.43 363.86 183.18 C 365.11 182.35 367.28 180.91 368.68 179.98 C 370.08 179.05 371.80 177.93 372.50 177.49 C 373.19 177.05 374.46 176.24 375.31 175.70 C 382.09 171.31 385.63 169.90 389.26 170.14 C 399.14 170.79 405.50 183.76 399.03 190.07 C 396.28 192.75 395.54 193.02 380.18 196.97 C 367.26 200.30 363.20 201.11 361.04 200.79 Z",
];
/** Rim colour of bubble i: logo orange and pink, alternately. The marks use it too. */
const rimColor = (i: number) => (i % 2 ? "#ff2975" : "#ff9800");

function BubbleSparks({ color }: { color: string }) {
  return (
    <svg className="bubble-sparks" viewBox="258 98 158 114" aria-hidden>
      {SPARK_FILLS.map((fill, k) => (
        <g key={k} style={{ "--k": k } as React.CSSProperties}>
          <path d={SPARK_OUTLINES[k]} fill="#160042" fillRule="evenodd" />
          <path d={fill} fill={color} fillRule="evenodd" />
        </g>
      ))}
    </svg>
  );
}

// At least 40px, so the finger holes still fit in the ring on a phone.
export const counterHalo = (counterR: number) => Math.max(40, Math.round(counterR * 0.42));

/**
 * Lays the bubbles out and decides how tall the field must be: tall enough
 * that every game gets its own bubble, and at least minHeight. Each game
 * appears exactly once (no repeats to fill leftover space).
 */
function layoutBubbles(
  games: Game[],
  width: number,
  viewportH: number,
  minHeight: number,
  clear: ScreenRect | null = null,
): { bubbles: Bubble[]; height: number } {
  if (!games.length || width < 50 || viewportH < 50) return { bubbles: [], height: minHeight };

  const rand = seededRandom(1090);
  const scale = Math.min(width, viewportH);
  const maxR = Math.max(70, scale * 0.17);
  const minR = Math.max(34, scale * 0.06);
  const gap = CLEARANCE + 2;

  // Most-played games get the biggest bubbles.
  const ranked = [...games].sort((a, b) => (b.plays ?? 0) - (a.plays ?? 0));
  const n = ranked.length;

  const sizeFor = (rankT: number) => {
    const jitter = 0.75 + rand() * 0.5;
    return Math.min(maxR, Math.max(minR, (minR + (maxR - minR) * Math.pow(rankT, 1.4)) * jitter));
  };
  // Sorted so the jitter never lets a less-played game outgrow a more-played one.
  const firstRadii = ranked.map((_, i) => sizeFor(1 - i / Math.max(1, n - 1))).sort((a, b) => b - a);

  // Height: room for every game's bubble (plus its share of the gaps) at a
  // packing density random placement can reliably reach.
  const needed = firstRadii.reduce((sum, r) => sum + Math.PI * (r + gap / 2) ** 2, 0) / 0.4;
  const height = Math.max(minHeight, Math.ceil(needed / width));

  const placed: Bubble[] = [];
  // Placed bubbles bucketed into horizontal bands, so collision checks stay
  // fast on tall fields. Two bubbles can only touch if they're in adjacent bands.
  const bandH = 2 * maxR + gap;
  const bands = new Map<number, Bubble[]>();

  // Kept clear: the top-left corner (fixed site logo card) and a bottom-centre
  // notch so the last row isn't hidden behind the counter at the end of the scroll.
  const counterR = Math.max(70, Math.min(width, viewportH) * 0.17);
  const obstacles = [
    { x: 44, y: 44, r: 68 },
    { x: width / 2, y: height + counterR * 0.15, r: counterR + counterHalo(counterR) + 6 },
  ];

  // Tiny tolerance so a bubble placed exactly touching its neighbours'
  // clearance (see tangentSpots) isn't rejected by floating-point rounding.
  const EPS = 0.01;

  const fits = (x: number, y: number, r: number) => {
    if (x - r < 2 - EPS || x + r > width - 2 + EPS || y - r < 2 - EPS || y + r > height - 2 + EPS) return false;
    for (const o of obstacles) {
      const dx = x - o.x, dy = y - o.y;
      const m = r + o.r + gap - EPS;
      if (dx * dx + dy * dy < m * m) return false;
    }
    if (clear && distToRect(x, y, clear) < r + gap - EPS) return false;
    const band = Math.floor(y / bandH);
    for (let k = band - 1; k <= band + 1; k++) {
      for (const b of bands.get(k) ?? []) {
        const dx = x - b.x, dy = y - b.y;
        const m = r + b.r + gap - EPS;
        if (dx * dx + dy * dy < m * m) return false;
      }
    }
    return true;
  };

  const add = (game: Game, x: number, y: number, r: number) => {
    const bubble: Bubble = {
      game,
      x,
      y,
      r,
      depth: 0.35 + 0.65 * (1 - Math.min(1, Math.max(0, (r - minR) / Math.max(1, maxR - minR)))),
      sway: rand() * 2 - 1,
      delay: -rand() * 6,
      duration: 5 + rand() * 4,
    };
    placed.push(bubble);
    const band = Math.floor(y / bandH);
    const list = bands.get(band);
    if (list) list.push(bubble);
    else bands.set(band, [bubble]);
  };

  /**
   * Snug spots for a bubble of radius r with its centre between y0 and y1:
   * touching (with the clearance gap) two existing bubbles, a bubble and a
   * field edge, or a field corner. Any hole a bubble fits in has such a spot.
   */
  const reach = 2 * maxR + 2 * gap;
  const tangentSpots = (r: number, y0: number, y1: number) => {
    const spots: Array<[number, number]> = [];
    const lo = r + 2, hiX = width - r - 2, hiY = height - r - 2;
    spots.push([lo, lo], [hiX, lo], [lo, hiY], [hiX, hiY]);

    // Only bubbles near the window can border a spot inside it.
    const circles: Array<{ x: number; y: number; r: number }> = [...obstacles];
    for (let k = Math.floor((y0 - reach) / bandH); k <= Math.floor((y1 + reach) / bandH); k++) {
      circles.push(...(bands.get(k) ?? []));
    }

    for (let ai = 0; ai < circles.length; ai++) {
      const a = circles[ai];
      const ra = a.r + r + gap;
      if (a.y + ra < y0 || a.y - ra > y1) continue;
      // touching a bubble and an edge
      for (const x0 of [lo, hiX]) {
        const h2 = ra * ra - (x0 - a.x) * (x0 - a.x);
        if (h2 >= 0) { const h = Math.sqrt(h2); spots.push([x0, a.y - h], [x0, a.y + h]); }
      }
      for (const ey of [lo, hiY]) {
        const h2 = ra * ra - (ey - a.y) * (ey - a.y);
        if (h2 >= 0) { const h = Math.sqrt(h2); spots.push([a.x - h, ey], [a.x + h, ey]); }
      }
      // touching two bubbles
      for (let bi = ai + 1; bi < circles.length; bi++) {
        const b = circles[bi];
        const rb = b.r + r + gap;
        const dx = b.x - a.x, dy = b.y - a.y;
        if (Math.abs(dy) > ra + rb || Math.abs(dx) > ra + rb) continue;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d === 0 || d > ra + rb || d < Math.abs(ra - rb)) continue;
        const along = (ra * ra - rb * rb + d * d) / (2 * d);
        const h = Math.sqrt(Math.max(0, ra * ra - along * along));
        const px = a.x + (along * dx) / d, py = a.y + (along * dy) / d;
        spots.push([px - (h * dy) / d, py + (h * dx) / d], [px + (h * dy) / d, py - (h * dx) / d]);
      }
    }
    return spots;
  };

  /** Highest snug spot for radius r with its centre between y0 and y1; null if none. */
  const snugSpotIn = (r: number, y0: number, y1: number): [number, number] | null => {
    let best: [number, number] | null = null;
    for (const [x, y] of tangentSpots(r, y0, y1)) {
      if (y < y0 || y > y1) continue;
      if ((!best || y < best[1] || (y === best[1] && x < best[0])) && fits(x, y, r)) best = [x, y];
    }
    return best;
  };

  /** Highest snug spot for radius r at or below fromY, searched one slice at a time. */
  const window = 4 * maxR;
  const snugSpot = (r: number, fromY = 0): [number, number] | null => {
    for (let y0 = fromY; y0 < height; y0 += window) {
      const spot = snugSpotIn(r, y0, y0 + window);
      if (spot) return spot;
    }
    return null;
  };

  // 1. Every game once, sized by rank and dropped at a random spot, so the big
  //    ones end up spread over the whole field.
  for (let i = 0; i < n; i++) {
    const game = ranked[i];
    let r = firstRadii[i];
    let done = false;
    while (!done && r >= minR * 0.5) {
      for (let t = 0; t < 250 && !done; t++) {
        const x = r + rand() * (width - 2 * r);
        const y = r + rand() * (height - 2 * r);
        if (fits(x, y, r)) { add(game, x, y, r); done = true; }
      }
      if (!done) {
        const spot = snugSpot(r);
        if (spot) { add(game, spot[0], spot[1], r); done = true; }
        else r *= 0.82;
      }
    }
  }

  return { bubbles: placed, height };
}

function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

function useViewportHeight() {
  const [h, setH] = useState(0);
  useEffect(() => {
    const update = () => setH(window.innerHeight);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return h;
}

/**
 * Makes bubbles float on scroll: every scroll step nudges each bubble with a
 * spring, so it lags behind, overshoots and settles like it's drifting in water.
 * Small bubbles react more than big ones. Runs only while something is moving.
 */
function useScrollFloat(
  bubbles: Bubble[],
  nodes: React.RefObject<(HTMLElement | null)[]>,
  width: number,
  height: number,
  field: React.RefObject<HTMLElement | null>,
  counterR: number,
  keepClear?: (vw: number) => ScreenRect | null,
) {
  useEffect(() => {
    if (!bubbles.length) return;
    // Reduced motion: no drifting, but bubbles still shrink away from the counter.
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const state = bubbles.map(() => ({ oy: 0, vy: 0, ox: 0, vx: 0 }));

    // Pairs of bubbles close enough that drifting could bring them together.
    // Each frame these are pushed apart if they get nearer than CLEARANCE.
    const reach = 2 * MAX_OFFSET + CLEARANCE;
    const largestR = Math.max(...bubbles.map((b) => b.r));
    const order = bubbles.map((_, i) => i).sort((a, b) => bubbles[a].y - bubbles[b].y);
    const pairs: Array<[number, number, number]> = []; // [i, j, minimum centre distance]
    for (let a = 0; a < order.length; a++) {
      const i = order[a];
      const bi = bubbles[i];
      for (let c = a + 1; c < order.length; c++) {
        const j = order[c];
        const bj = bubbles[j];
        if (bj.y - bi.y > bi.r + largestR + reach) break;
        const minD = bi.r + bj.r + CLEARANCE;
        const dx = bj.x - bi.x, dy = bj.y - bi.y;
        if (dx * dx + dy * dy < (minD + reach) * (minD + reach)) pairs.push([i, j, minD]);
      }
    }

    // Keep a bubble inside the field so nothing gets clipped at the edges.
    const keepInside = (k: number) => {
      const b = bubbles[k], s = state[k];
      s.ox = Math.max(b.r + 2 - b.x, Math.min(width - b.r - 2 - b.x, s.ox));
      s.oy = Math.max(b.r + 2 - b.y, Math.min(height - b.r - 2 - b.y, s.oy));
    };

    // Overlap of a pair right now (> 0 means they're too close), plus the unit
    // vector pointing from i to j.
    const overlap = (i: number, j: number, minD: number) => {
      const si = state[i], sj = state[j];
      const dx = bubbles[j].x + sj.ox - (bubbles[i].x + si.ox);
      const dy = bubbles[j].y + sj.oy - (bubbles[i].y + si.oy);
      const d = Math.sqrt(dx * dx + dy * dy) || 0.001;
      return { gap: minD - d, nx: dx / d, ny: dy / d };
    };

    const separate = () => {
      for (let iter = 0; iter < 8; iter++) {
        let any = false;
        for (const [i, j, minD] of pairs) {
          let o = overlap(i, j, minD);
          if (o.gap <= 0) continue;
          any = true;
          const si = state[i], sj = state[j];
          const { nx, ny } = o;

          // Split the push between both, but respect the field edges: if one is
          // pinned against an edge, the other takes the rest of the push.
          si.ox -= nx * o.gap / 2; si.oy -= ny * o.gap / 2; keepInside(i);
          sj.ox += nx * o.gap / 2; sj.oy += ny * o.gap / 2; keepInside(j);
          o = overlap(i, j, minD);
          if (o.gap > 0) { sj.ox += o.nx * o.gap; sj.oy += o.ny * o.gap; keepInside(j); }
          o = overlap(i, j, minD);
          if (o.gap > 0) { si.ox -= o.nx * o.gap; si.oy -= o.ny * o.gap; keepInside(i); }

          // Cancel the part of their velocities that drives them into each other.
          const closing = (sj.vx - si.vx) * nx + (sj.vy - si.vy) * ny;
          if (closing < 0) {
            si.vx += nx * closing / 2; si.vy += ny * closing / 2;
            sj.vx -= nx * closing / 2; sj.vy -= ny * closing / 2;
          }
        }
        if (!any) break;
      }
    };
    let lastY = window.scrollY;
    let lastT = 0;
    let raf = 0;
    let running = false;

    // Tuned per 60fps frame; scaled by the real frame time so it feels the same on any display.
    const STIFFNESS = 0.035;
    const DAMPING = 0.9;
    const PUSH = 0.12;

    const tick = (now: number) => {
      const f = lastT ? Math.min(3, (now - lastT) / 16.67) : 1;
      lastT = now;
      const y = window.scrollY;
      const dy = reduced ? 0 : Math.max(-120, Math.min(120, y - lastY));
      lastY = y;

      let moving = dy !== 0;
      const els = nodes.current;
      const damp = Math.pow(DAMPING, f);
      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        const s = state[i];
        // Scroll pushes the bubble against the scroll direction (it trails behind)…
        s.vy -= dy * b.depth * PUSH;
        s.vx += Math.abs(dy) * b.sway * b.depth * PUSH * 0.35;
        // …and a spring pulls it back home.
        s.vy = (s.vy - s.oy * STIFFNESS * f) * damp;
        s.vx = (s.vx - s.ox * STIFFNESS * f) * damp;
        s.oy = Math.max(-MAX_OFFSET, Math.min(MAX_OFFSET, s.oy + s.vy * f));
        s.ox = Math.max(-MAX_OFFSET, Math.min(MAX_OFFSET, s.ox + s.vx * f));
        keepInside(i);
      }

      separate();

      // The counter bubble is pinned to the bottom of the screen. Bubbles near
      // it shrink just enough that they (even hovered and mid-bob) never reach
      // under it or its halo, and grow back as they move away.
      const fr = field.current?.getBoundingClientRect();
      const vw = document.documentElement.clientWidth;
      const vh = document.documentElement.clientHeight;
      const cx = vw / 2 - (fr?.left ?? 0);
      const cy = vh + counterR * 0.15 - (fr?.top ?? 0);
      const keepOut = counterR + counterHalo(counterR) + 8;
      // The fixed box (ad), moved into field coordinates.
      const box = fr && keepClear?.(vw);
      const boxF = box ? { ...box, x: box.x - fr.left, y: box.y - fr.top } : null;

      for (let i = 0; i < bubbles.length; i++) {
        const s = state[i];
        const b = bubbles[i];
        if (Math.abs(s.oy) > 0.05 || Math.abs(s.vy) > 0.05 || Math.abs(s.ox) > 0.05 || Math.abs(s.vx) > 0.05) {
          moving = true;
        } else {
          s.oy = s.vy = s.ox = s.vx = 0;
        }
        const el = els?.[i];
        if (!el) continue;
        const reach = b.r * HOVER_SCALE + BOB_PX;
        const ddx = b.x + s.ox - cx, ddy = b.y + s.oy - cy;
        let k = 1;
        if (fr && Math.abs(ddy) < keepOut + reach && Math.abs(ddx) < keepOut + reach) {
          const room = Math.sqrt(ddx * ddx + ddy * ddy) - keepOut;
          k = Math.max(0, Math.min(1, room / reach));
        }
        if (boxF) {
          const room = distToRect(b.x + s.ox, b.y + s.oy, boxF) - 8;
          if (room < reach) k = Math.min(k, Math.max(0, room / reach));
        }
        el.style.transform =
          `translate3d(${s.ox.toFixed(2)}px, ${s.oy.toFixed(2)}px, 0)` + (k < 1 ? ` scale(${k.toFixed(3)})` : "");
        el.style.visibility = k < 0.02 ? "hidden" : "";
      }

      if (moving) raf = requestAnimationFrame(tick);
      else {
        running = false;
        lastT = 0;
      }
    };

    const onScroll = () => {
      if (!running) {
        running = true;
        raf = requestAnimationFrame(tick);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll(); // size bubbles near the counter right away
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [bubbles, nodes, width, height, field, counterR, keepClear]);
}

interface HoverState {
  game: Game;
  el: HTMLElement;
  rect: DOMRect;
  /** Opened by a tap (touch / pen) rather than by the mouse hovering. */
  touch?: boolean;
}

/**
 * Tracks the bubble whose details card is open. With a mouse: the bubble under
 * the pointer. With touch (no hover): the first tap on a bubble opens its card,
 * a second tap on it (or a tap on the card) opens the game, and a tap anywhere
 * else closes the card. Its screen position is re-read while scrolling so the
 * card follows it.
 */
function useBubbleHover() {
  const [hover, setHover] = useState<HoverState | null>(null);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Read inside event handlers, so the memoised bubbles don't rebuild on every open/close.
  const openEl = useRef<HTMLElement | null>(null);
  const lastPointer = useRef<string>("mouse");
  useEffect(() => { openEl.current = hover?.el ?? null; }, [hover?.el]);

  const enter = useCallback((game: Game, e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
    const el = e.currentTarget;
    setHover({ game, el, rect: el.getBoundingClientRect() });
  }, []);

  /** Remembers what kind of pointer pressed a bubble, for the click that follows. */
  const down = useCallback((e: React.PointerEvent<HTMLElement>) => {
    lastPointer.current = e.pointerType;
  }, []);

  /** Click on a bubble. A tap on a bubble whose card isn't open opens the card instead of the game. */
  const tap = useCallback((game: Game, e: React.MouseEvent<HTMLElement>) => {
    if (lastPointer.current === "mouse") return;
    const el = e.currentTarget;
    if (openEl.current === el) return; // second tap: follow the link
    e.preventDefault();
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
    setHover({ game, el, rect: el.getBoundingClientRect(), touch: true });
  }, []);

  // A tapped-open card closes on a tap anywhere except its card or its bubble.
  const isTouch = !!hover?.touch;
  useEffect(() => {
    if (!isTouch) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (openEl.current?.contains(t) || (t as Element).closest?.(".bubble-details")) return;
      setHover(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [isTouch]);

  // Small delay so gliding from one bubble to the next doesn't flash the blur off and on.
  const leave = useCallback(() => {
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
    leaveTimer.current = setTimeout(() => setHover(null), 120);
  }, []);

  // The pointer reached the details card: keep it (and its bubble) open.
  const keep = useCallback(() => {
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
  }, []);

  // Keeps the bubble looking hovered while the pointer is over its card.
  useEffect(() => {
    const el = hover?.el;
    if (!el) return;
    el.classList.add("is-active");
    return () => el.classList.remove("is-active");
  }, [hover?.el]);

  useEffect(() => {
    if (!hover) return;
    let raf = 0;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (!hover.el.isConnected) return setHover(null);
        setHover((h) => (h && h.el === hover.el ? { ...h, rect: h.el.getBoundingClientRect() } : h));
      });
    };
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [hover?.el]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => { if (leaveTimer.current) clearTimeout(leaveTimer.current); }, []);

  return { hover, enter, leave, keep, down, tap };
}

const CARD_W = 300;
const CARD_GAP = 18;

function formatCount(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(n);
}

/**
 * The game's trailer, playing muted on a loop while the card is open. It fades
 * in over the thumbnail once frames are actually playing, and stays hidden if
 * the video fails to load, so the thumbnail is always the fallback.
 */
function TrailerVideo({ src }: { src: string }) {
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <>
      <video
        src={src}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        onPlaying={() => setPlaying(true)}
        onError={() => setFailed(true)}
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
          playing ? "opacity-100" : "opacity-0"
        }`}
      />
      {!playing && (
        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide bg-black/55 text-white">
          Trailer…
        </span>
      )}
    </>
  );
}

/** Details card shown beside the hovered bubble, on whichever side has room. */
function BubbleDetails({
  game,
  rect,
  touch,
  counterR,
  avoid,
  onEnter,
  onLeave,
}: {
  game: Game;
  rect: DOMRect;
  /** Opened by a tap: placed above or below the bubble (phones have no room beside it). */
  touch: boolean;
  /** Radius of the counter bubble at the bottom of the screen; the card never covers it. */
  counterR: number;
  /** A fixed box on screen (the ad) the card must not slide under. */
  avoid?: ScreenRect | null;
  onEnter: () => void;
  onLeave: () => void;
}) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  // Real height, measured after the first render (390 is a close first guess).
  const cardRef = useRef<HTMLAnchorElement>(null);
  const [cardH, setCardH] = useState(390);
  useLayoutEffect(() => {
    const h = cardRef.current?.offsetHeight;
    if (h && h !== cardH) setCardH(h);
  });

  /** Where the card goes on one side of the bubble: beside it, vertically centred on it. */
  const place = (side: "left" | "right", minTop = 12) => {
    const left =
      side === "right"
        ? Math.min(rect.right + CARD_GAP, vw - CARD_W - 12)
        : Math.max(12, rect.left - CARD_GAP - CARD_W);
    // Lowest the card may reach: the bottom of the screen, or, where the card
    // sits over the counter bubble (and its halo), just above that circle.
    let maxBottom = vh - 12;
    const cx = vw / 2;
    const cy = vh + counterR * 0.15;
    const cr = counterR + counterHalo(counterR) + 10;
    const dx = Math.max(0, left - cx, cx - (left + CARD_W));
    if (dx < cr) maxBottom = Math.min(maxBottom, cy - Math.sqrt(cr * cr - dx * dx));
    const top = Math.max(minTop, Math.min(maxBottom - cardH, rect.top + rect.height / 2 - cardH / 2));
    return { side, left, top };
  };
  const hitsAd = ({ left, top }: { left: number; top: number }) =>
    !!avoid &&
    left < avoid.x + avoid.w + 8 && left + CARD_W > avoid.x - 8 &&
    top < avoid.y + avoid.h + 8 && top + cardH > avoid.y - 8;

  // The side with room first; if the card would slide under the ad there, the
  // other side; if both would, just below the ad on the first side.
  const roomRight = vw - rect.right;
  const first = roomRight >= CARD_W + CARD_GAP + 12 || roomRight >= rect.left ? "right" : "left";
  let spot = place(first);
  if (hitsAd(spot)) {
    const other = place(first === "right" ? "left" : "right");
    spot = !hitsAd(other) ? other : place(first, avoid!.y + avoid!.h + 12);
  }
  const { side } = spot;
  let { left, top } = spot;
  let width = CARD_W;

  // Tapped open on a narrow screen (a phone): no room beside the bubble, so the
  // card is centred across the screen, under the bubble if it fits there, else
  // above it, else as low as it can go above the logo bubble.
  if (touch && vw < 2 * CARD_W + 2 * CARD_GAP + 24) {
    width = Math.min(CARD_W, vw - 24);
    left = (vw - width) / 2;
    const cy = vh + counterR * 0.15;
    const cr = counterR + counterHalo(counterR) + 10;
    const maxBottom = Math.min(vh - 12, cy - cr);
    const below = rect.bottom + 10;
    const above = rect.top - 10 - cardH;
    top = below + cardH <= maxBottom ? below : above >= 12 ? above : Math.max(12, maxBottom - cardH);
  }

  const rating = Math.max(0, Math.min(5, game.rating ?? 0));
  const description = game.description?.trim();

  return (
    <Link
      ref={cardRef}
      key={game.slug}
      href={`/games/${game.slug}`}
      className={`bubble-details bubble-details-${side}`}
      style={{ left, top, width, "--bridge": `${CARD_GAP + 4}px` } as React.CSSProperties}
      onPointerEnter={onEnter}
      onPointerLeave={(e) => { if (e.pointerType === "mouse") onLeave(); }}
    >
      <div className="relative aspect-video overflow-hidden rounded-t-2xl bg-slate-900">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={game.thumbnail} alt="" className="absolute inset-0 w-full h-full object-cover" />
        {game.previewVideo && <TrailerVideo src={game.previewVideo} />}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        {game.category && (
          <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wide bg-white/90 text-slate-800">
            {game.category}
          </span>
        )}
        <h3 className="absolute bottom-2.5 left-3.5 right-3.5 text-white font-black text-lg leading-tight drop-shadow">
          {game.title}
        </h3>
      </div>

      <div className="p-3.5 flex flex-col gap-2.5">
        <div className="flex items-center gap-3 text-[13px] font-bold text-slate-600">
          <span className="flex items-center gap-1 text-amber-500">
            {"★".repeat(Math.round(rating))}
            <span className="text-slate-300">{"★".repeat(5 - Math.round(rating))}</span>
            <span className="ml-1 text-slate-600">{rating.toFixed(1)}</span>
          </span>
          <span>▶ {formatCount(game.plays ?? 0)} plays</span>
        </div>

        {description && (
          <p className="text-[13px] leading-snug text-slate-600 line-clamp-3">{description}</p>
        )}

        {game.tags?.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {game.tags.slice(0, 4).map((t) => (
              <span key={t} className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600">
                {t}
              </span>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between pt-1 text-[12px] font-bold">
          <span className="text-slate-400 truncate">{game.publisher ? `by ${game.publisher}` : ""}</span>
          {/* The whole card is the link to the game; this is its play button */}
          <span
            className="shrink-0 inline-flex items-center gap-1.5 pl-3 pr-4 py-1.5 rounded-full text-white text-[13px] font-extrabold transition-transform hover:scale-105"
            style={{ background: "linear-gradient(135deg, #ff9800 0%, #ff2975 100%)", boxShadow: "0 4px 12px rgba(255,41,117,0.35)" }}
          >
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor" aria-hidden>
              <path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l10.6-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14z" />
            </svg>
            Play
          </span>
        </div>
      </div>
    </Link>
  );
}

/*
 * Motion on the game bubbles (on each one's .bubble-pop layer):
 * - pop-in: each new set of games (first load, a search, a genre) pops in with a spring,
 *   rippling outward from the logo bubble at the bottom centre;
 * - wobble: a jelly squish-and-wobble when the mouse comes over a bubble;
 * - press: squashes a little while pressed, springs back on release.
 * With reduced motion, none of it: the bubbles are simply there.
 */
/** The .bubble-pop layer's box (also in globals.css; inline so a stale stylesheet can't make it an inline span, which can't be scaled). */
const POP: React.CSSProperties = { display: "block", width: "100%", height: "100%" };
const POP_HIDDEN: React.CSSProperties = { ...POP, opacity: 0, transform: "scale(0)" };

function usePopIn(
  bubbles: { x: number; y: number; r: number }[],
  games: Game[],
  nodes: React.RefObject<(HTMLElement | null)[]>,
  width: number,
  viewportH: number,
  loading: boolean,
) {
  const reduce = useReducedMotion();
  const popped = useRef<Game[] | null>(null);

  useEffect(() => {
    // Wait until the bubbles are actually on the page, or the pop-in would be
    // "used up" with nothing to animate and they'd stay hidden.
    if (reduce || loading || !bubbles.length || !nodes.current?.[0]) return;
    // Same games, new layout (the window was resized, e.g. DevTools opened): the
    // new bubble nodes start hidden, so show them straight away. Without this they
    // stayed at scale 0 and the field looked empty.
    if (popped.current === games) {
      bubbles.forEach((_, i) => {
        const pop = nodes.current?.[i]?.querySelector<HTMLElement>(".bubble-pop");
        if (pop) { pop.style.opacity = "1"; pop.style.transform = "none"; }
      });
      return;
    }
    popped.current = games;
    const cx = width / 2;
    const cy = viewportH; // the logo bubble sits on the bottom edge of the screen
    bubbles.forEach((b, i) => {
      const pop = nodes.current?.[i]?.querySelector<HTMLElement>(".bubble-pop");
      if (!pop) return;
      // nearer the logo bubble first; the far ones (beyond a screen) all come together
      const delay = Math.min(Math.hypot(b.x - cx, b.y - cy) / 650, 1.6);
      animate(pop, { scale: [0, 1], opacity: [0, 1] }, {
        // a slow, soft spring: each bubble takes about a second to swell and settle
        scale: { type: "spring", stiffness: 90, damping: 11, mass: 1.2, delay },
        opacity: { duration: 0.5, delay },
      });
    });
  }, [bubbles, games, nodes, width, viewportH, reduce, loading]);

  return useMemo(() => {
    const layer = (el: HTMLElement) => el.querySelector<HTMLElement>(".bubble-pop");
    return {
      /** Start hidden (scale 0) until the pop-in plays, unless motion is reduced. */
      hidden: !reduce,
      wobble(el: HTMLElement) {
        const pop = layer(el);
        if (!reduce && pop)
          animate(pop, { scaleX: [1, 1.09, 0.95, 1.03, 0.99, 1], scaleY: [1, 0.92, 1.06, 0.98, 1.01, 1] }, { duration: 0.6, ease: "easeOut" });
      },
      press(el: HTMLElement) {
        const pop = layer(el);
        if (!reduce && pop) animate(pop, { scale: 0.9 }, { type: "spring", stiffness: 500, damping: 25 });
      },
      release(el: HTMLElement) {
        const pop = layer(el);
        if (!reduce && pop) animate(pop, { scale: 1 }, { type: "spring", stiffness: 400, damping: 12 });
      },
    };
  }, [reduce]);
}

export default function BubbleField({
  games,
  loading = false,
  onSearch,
  onGenre,
  minScreens = 1,
  keepClear,
}: BubbleFieldProps) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const viewportH = useViewportHeight();

  const minHeight = Math.max(360, viewportH * minScreens - 40);
  // Until the field and screen are measured (server render, first paint), the
  // counter is sized in CSS from the same formula, so it never starts at a
  // guessed size and then jumps to the real one.
  const ready = width > 0 && viewportH > 0;
  const counterR = Math.max(70, Math.min(width || 1280, viewportH || 860) * 0.17);
  const counterVars = (ready ? { "--cr": `${counterR}px` } : {}) as React.CSSProperties;

  const { bubbles, height } = useMemo(() => {
    // The box at the top of the page, in field coordinates. The field sits in the
    // page with equal padding on every side, so its offset is half the spare width.
    const vw = typeof window === "undefined" ? 0 : document.documentElement.clientWidth;
    const box = width && vw && keepClear ? keepClear(vw) : null;
    const pad = (vw - width) / 2;
    const clear = box ? { ...box, x: box.x - pad, y: box.y - pad } : null;
    return layoutBubbles(games, width, viewportH, minHeight, clear);
  }, [games, width, viewportH, minHeight, keepClear]);

  const nodes = useRef<(HTMLElement | null)[]>([]);
  useScrollFloat(bubbles, nodes, width, height, ref, counterR, keepClear);

  const { hover, enter, leave, keep, down, tap } = useBubbleHover();
  const pops = usePopIn(bubbles, games, nodes, width, viewportH, loading);

  // Bubbles are memoised so hovering (which re-renders the field) doesn't rebuild them all.
  const bubbleNodes = useMemo(
    () =>
      bubbles.map((b, i) => (
            <Link
              key={`${b.game._id ?? b.game.slug}-${i}`}
              ref={(el) => { nodes.current[i] = el; }}
              href={`/games/${b.game.slug}`}
              aria-label={b.game.title}
              className="bubble absolute"
              onPointerEnter={(e) => {
                enter(b.game, e);
                if (e.pointerType === "mouse") pops.wobble(e.currentTarget);
              }}
              onPointerLeave={(e) => {
                // A finger "leaves" every time it lifts; only the mouse closes the card by leaving.
                if (e.pointerType === "mouse") leave();
                pops.release(e.currentTarget);
              }}
              onPointerDown={(e) => {
                down(e);
                pops.press(e.currentTarget);
              }}
              onClick={(e) => tap(b.game, e)}
              onPointerUp={(e) => pops.release(e.currentTarget)}
              style={{
                left: b.x - b.r,
                top: b.y - b.r,
                width: b.r * 2,
                height: b.r * 2,
              }}
            >
              <span
                className="bubble-bob"
                style={{ animationDelay: `${b.delay}s`, animationDuration: `${b.duration}s` }}
              >
                {/* Motion's own layer (pop-in, wobble, press), so it never fights the bob or the hover grow */}
                <span className="bubble-pop" style={pops.hidden ? POP_HIDDEN : POP}>
                <span
                  className="bubble-inner"
                  style={{
                    "--hover-scale": HOVER_SCALE,
                    // Logo colours: rims alternate orange and pink
                    "--rim": rimColor(i),
                    "--rim-w": `${Math.max(2, Math.round(b.r * 0.035))}px`,
                  } as React.CSSProperties}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={b.game.thumbnail}
                    alt=""
                    loading="lazy"
                    draggable={false}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <span className="bubble-shine" />
                  {b.r > 38 && <span className="bubble-title">{b.game.title}</span>}
                </span>
                <BubbleSparks color={rimColor(i)} />
                </span>
              </span>
            </Link>
          )),
    [bubbles, enter, leave, down, tap, pops],
  );

  return (
    <>
      <div
        ref={ref}
        className={`relative w-full overflow-hidden bubble-field${hover ? " is-focused" : ""}`}
        style={{ height: viewportH ? height : "calc(100dvh - 40px)" }}
      >
        {!loading && bubbleNodes}

        {loading && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-12 h-12 rounded-full border-4 border-slate-400 border-t-transparent animate-spin" />
          </div>
        )}
      </div>

      {/* Hover focus: blurs everything behind the hovered bubble, which is lifted above it */}
      <div className={`bubble-focus-blur${hover ? " is-on" : ""}`} aria-hidden />
      {hover && (
        <BubbleDetails
          game={hover.game}
          rect={hover.rect}
          touch={!!hover.touch}
          counterR={counterR}
          avoid={keepClear?.(document.documentElement.clientWidth)}
          onEnter={keep}
          onLeave={leave}
        />
      )}

      {/* Counter bubble — pinned to the bottom of the screen; bubbles float behind it.
          --cr is its radius: measured in JS once known, else the CSS version of the
          same formula (field width = screen minus the page padding: 12px, md+ 20px). */}
      <div
        className="[--pad:24px] md:[--pad:40px] [--cr:max(70px,calc(min(100vw_-_var(--pad),100dvh)*0.17))] [--halo:max(40px,calc(var(--cr)*0.42))]"
        style={counterVars}
      >
      <div
        className="bubble-counter-halo fixed left-1/2"
        aria-hidden
        style={{
          width: "calc((var(--cr) + var(--halo)) * 2)",
          height: "calc((var(--cr) + var(--halo)) * 2)",
          bottom: "calc(var(--cr) * -1.15 - var(--halo))",
          transform: "translateX(-50%)",
        }}
      />
      <div
        className="bubble-counter fixed left-1/2 flex flex-col items-center"
        style={{
          width: "calc(var(--cr) * 2)",
          height: "calc(var(--cr) * 2)",
          bottom: "calc(var(--cr) * -1.15)",
          transform: "translateX(-50%)",
          paddingTop: "calc(var(--cr) * 0.08)",
        }}
      >
        {/* Brand logo: this page has no logo card, so the big bubble carries the logo */}
        <Link
          href="/"
          className="block hover:opacity-85 transition-opacity"
          style={{ filter: "drop-shadow(0 0 8px rgba(255,152,0,0.4))" }}
          aria-label="Mazaa Games home"
        >
          <Image
            src="/brand/mazaa-games-logo.gif"
            alt="Mazaa Games"
            width={800}
            height={800}
            unoptimized
            preload
            style={{ width: "calc(var(--cr) * 0.68)", height: "auto" }}
          />
        </Link>
      </div>
      </div>

      {/* Sign in / profile and search, beside the logo bubble (laid out in JS, so only once measured) */}
      {ready && (
        <BubbleActions counterR={counterR} halo={counterHalo(counterR)} fieldWidth={width} onSearch={onSearch} onGenre={onGenre} />
      )}
    </>
  );
}
