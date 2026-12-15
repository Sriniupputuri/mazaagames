"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Game } from "@/types";
import BubbleActions from "@/components/BubbleActions";

interface BubbleFieldProps {
  games: Game[];
  loading?: boolean;
  /** Called with the search text from the Search bubble. */
  onSearch?: (q: string) => void;
  /** Minimum field height, in screen heights. The field grows past this for big catalogs. */
  minScreens?: number;
}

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
/** Width of the frosted, see-through halo around the counter bubble. */
const COUNTER_HALO = 22;

/**
 * Lays the bubbles out and decides how tall the field must be: tall enough
 * that every game gets its own bubble, and at least minHeight. Leftover space
 * is filled with repeats until no hole is left that even the smallest bubble fits in.
 */
function layoutBubbles(
  games: Game[],
  width: number,
  viewportH: number,
  minHeight: number,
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
  const counterR = Math.max(90, Math.min(width, viewportH) * 0.24);
  const obstacles = [
    { x: 44, y: 44, r: 68 },
    { x: width / 2, y: height + counterR * 0.15, r: counterR + COUNTER_HALO + 6 },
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

  // 2. Fill the gaps with repeats, top to bottom. Each step finds the highest
  //    hole that even the smallest bubble fits in, then puts the biggest
  //    bubble (up to a random size) that fits right there. Everything above
  //    that hole is already full, so the search never needs to look back up.
  const fillMinR = Math.max(24, minR * 0.7);
  let fromY = 0;
  for (let i = 0; placed.length < 4000; i++) {
    const hole = snugSpot(fillMinR, fromY);
    if (!hole) break;
    fromY = hole[1] - 0.5;

    // A repeat is never bigger than its game's main bubble, so the biggest
    // circles always belong to the most-played games.
    const gi = i % n;
    let r = Math.min(sizeFor(0.1 + rand() * 0.7), firstRadii[gi]);
    let spot: [number, number] | null = null;
    while (r > fillMinR) {
      // A bigger bubble filling this hole sits at most (r - fillMinR) lower.
      spot = snugSpotIn(r, fromY, hole[1] + 2 * (r - fillMinR));
      if (spot) break;
      r = Math.max(fillMinR, r * 0.85);
    }
    if (!spot) { r = fillMinR; spot = hole; }
    add(ranked[gi], spot[0], spot[1], r);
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
      const keepOut = counterR + COUNTER_HALO + 8;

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
  }, [bubbles, nodes, width, height, field, counterR]);
}

interface HoverState {
  game: Game;
  el: HTMLElement;
  rect: DOMRect;
}

/**
 * Tracks the bubble under the mouse (mouse only: on touch a tap just opens the
 * game). Its screen position is re-read while scrolling so the card follows it.
 */
function useBubbleHover() {
  const [hover, setHover] = useState<HoverState | null>(null);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const enter = useCallback((game: Game, e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
    const el = e.currentTarget;
    setHover({ game, el, rect: el.getBoundingClientRect() });
  }, []);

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

  return { hover, enter, leave, keep };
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
  counterR,
  onEnter,
  onLeave,
}: {
  game: Game;
  rect: DOMRect;
  /** Radius of the counter bubble at the bottom of the screen; the card never covers it. */
  counterR: number;
  onEnter: () => void;
  onLeave: () => void;
}) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const roomRight = vw - rect.right;
  const side = roomRight >= CARD_W + CARD_GAP + 12 || roomRight >= rect.left ? "right" : "left";
  const left =
    side === "right"
      ? Math.min(rect.right + CARD_GAP, vw - CARD_W - 12)
      : Math.max(12, rect.left - CARD_GAP - CARD_W);
  // Real height, measured after the first render (390 is a close first guess).
  const cardRef = useRef<HTMLAnchorElement>(null);
  const [cardH, setCardH] = useState(390);
  useLayoutEffect(() => {
    const h = cardRef.current?.offsetHeight;
    if (h && h !== cardH) setCardH(h);
  });

  // Lowest the card may reach: the bottom of the screen, or, where the card
  // sits over the counter bubble (and its halo), just above that circle.
  let maxBottom = vh - 12;
  const cx = vw / 2;
  const cy = vh + counterR * 0.15;
  const cr = counterR + COUNTER_HALO + 10;
  const dx = Math.max(0, left - cx, cx - (left + CARD_W));
  if (dx < cr) maxBottom = Math.min(maxBottom, cy - Math.sqrt(cr * cr - dx * dx));

  const top = Math.max(12, Math.min(maxBottom - cardH, rect.top + rect.height / 2 - cardH / 2));

  const rating = Math.max(0, Math.min(5, game.rating ?? 0));
  const description = game.description?.trim();

  return (
    <Link
      ref={cardRef}
      key={game.slug}
      href={`/games/${game.slug}`}
      className={`bubble-details bubble-details-${side}`}
      style={{ left, top, width: CARD_W, "--bridge": `${CARD_GAP + 4}px` } as React.CSSProperties}
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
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
          <span className="text-blue-600 shrink-0">Click to play →</span>
        </div>
      </div>
    </Link>
  );
}

export default function BubbleField({
  games,
  loading = false,
  onSearch,
  minScreens = 2,
}: BubbleFieldProps) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const viewportH = useViewportHeight();

  const minHeight = Math.max(360, viewportH * minScreens - 40);
  const counterR = Math.max(90, Math.min(width || 1280, viewportH || 860) * 0.24);

  const { bubbles, height } = useMemo(
    () => layoutBubbles(games, width, viewportH, minHeight),
    [games, width, viewportH, minHeight],
  );

  const nodes = useRef<(HTMLElement | null)[]>([]);
  useScrollFloat(bubbles, nodes, width, height, ref, counterR);

  const { hover, enter, leave, keep } = useBubbleHover();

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
              onPointerEnter={(e) => enter(b.game, e)}
              onPointerLeave={leave}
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
                <span
                  className="bubble-inner"
                  style={{ "--hover-scale": HOVER_SCALE } as React.CSSProperties}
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
              </span>
            </Link>
          )),
    [bubbles, enter, leave],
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
          counterR={counterR}
          onEnter={keep}
          onLeave={leave}
        />
      )}

      {/* Counter bubble — pinned to the bottom of the screen; bubbles float behind it */}
      <div
        className="bubble-counter-halo fixed left-1/2"
        aria-hidden
        style={{
          width: (counterR + COUNTER_HALO) * 2,
          height: (counterR + COUNTER_HALO) * 2,
          bottom: -counterR * 1.15 - COUNTER_HALO,
          transform: "translateX(-50%)",
        }}
      />
      <div
        className="bubble-counter fixed left-1/2 flex flex-col items-center"
        style={{
          width: counterR * 2,
          height: counterR * 2,
          bottom: -counterR * 1.15,
          transform: "translateX(-50%)",
          paddingTop: counterR * 0.24,
        }}
      >
        {/* Brand logo: this page has no logo card, so the big bubble carries the logo */}
        <Link
          href="/"
          className="flex flex-col items-center gradient-text font-extrabold tracking-tight hover:opacity-85 transition-opacity"
          style={{
            fontSize: Math.max(22, counterR * 0.19),
            lineHeight: 1.02,
            filter: "drop-shadow(1px 2px 0px rgba(140,45,0,1)) drop-shadow(0 0 8px rgba(249,115,22,0.4))",
          }}
          aria-label="Mythri Games home"
        >
          <span>Mythri</span>
          <span>Games</span>
        </Link>
      </div>

      {/* Sign in / profile and search, beside the logo bubble */}
      <BubbleActions counterR={counterR} halo={COUNTER_HALO} fieldWidth={width} onSearch={onSearch} />
    </>
  );
}
