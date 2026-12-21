"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { stagger, useAnimate, usePresence, useReducedMotion, type AnimationSequence } from "motion/react";

/*
 * A panel that opens out of the logo bubble at the bottom of the bubbles page,
 * instead of going to another page. Escape, the close button, or a press outside
 * it (but not on the dial, so the dial's own icon can toggle it) closes it.
 *
 * Every animation here is Motion (motion.dev). It opens with a circle reveal (0.75s, easing out): a
 * circle grows from the middle of the panel's bottom edge, just above the logo
 * bubble, and uncovers the whole panel; then the contents slide in one by one.
 * Closing shrinks the circle back down to that point. Render it inside
 * <AnimatePresence> so the closing can play.
 */

interface Props {
  /** Distance from the bottom of the screen to the panel's bottom edge. */
  bottom: number;
  /** Width of the bubble field, to keep the panel on screen. */
  fieldWidth: number;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** Over the bubbles and their cards (50), under the genre ring (58), dial (59) and logo bubble (60). */
const BACKDROP: CSSProperties = {
  position: "fixed",
  inset: 0,
  zIndex: 57,
  background: "radial-gradient(ellipse at 50% 100%, rgba(40,10,100,0.35) 0%, rgba(15,23,42,0.45) 70%)",
  backdropFilter: "blur(6px)",
  WebkitBackdropFilter: "blur(6px)",
};

const SHADOW = "0 20px 50px rgba(40,10,100, 0.3)";
const NO_SHADOW = "0 0px 0px rgba(40,10,100, 0)";

/** The reveal circle, from the middle of the panel's bottom edge: shut, and big enough to uncover it all. */
const SHUT = "circle(0% at 50% 100%)";
const OPEN = "circle(150% at 50% 100%)";
/** Quick and snappy: fast off the mark, easing out into place. */
const REVEAL_EASE: [number, number, number, number] = [0.33, 1, 0.68, 1];

const ITEMS = ".dial-popup-body > * > *"; // the sections of the panel's contents

export default function DialPopup({ bottom, fieldWidth, title, onClose, children }: Props) {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const [isPresent, safeToRemove] = usePresence();
  const reduce = useReducedMotion();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const onDown = (e: PointerEvent) => {
      const t = e.target as Element | null;
      if (!t || panel.current?.contains(t) || t.closest(".bubble-dial, .bubble-counter")) return;
      onClose();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown, true);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown, true);
    };
  }, [onClose]);

  // Reveal on mount; close back down when AnimatePresence lets go of it.
  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    if (reduce) {
      if (isPresent) el.focus();
      else safeToRemove?.();
      return;
    }
    if (isPresent) {
      el.focus();
      const open: AnimationSequence = [
        [ITEMS, { opacity: 0 }, { duration: 0, at: 0 }],
        [".dial-popup-backdrop", { opacity: [0, 1] }, { duration: 0.45, ease: "easeOut", at: 0 }],
        [el, { clipPath: [SHUT, OPEN] }, { duration: 0.75, ease: REVEAL_EASE, at: 0 }],
        [el, { boxShadow: [NO_SHADOW, SHADOW] }, { duration: 0.3, at: 0.55 }],
        // the contents slide in, one after another, as the circle opens past them
        [ITEMS, { opacity: [0, 1], y: [14, 0] }, { duration: 0.4, ease: [0.22, 1, 0.36, 1], delay: stagger(0.07), at: 0.3 }],
      ];
      // Done: no clip left, so the shadow, focus rings and hover lifts are never cut off.
      animate(open).then(() => {
        el.style.clipPath = "none";
      });
    } else {
      const close: AnimationSequence = [
        [el, { boxShadow: NO_SHADOW }, { duration: 0.1, at: 0 }],
        [el, { clipPath: [OPEN, SHUT] }, { duration: 0.45, ease: "easeIn", at: 0 }],
        [".dial-popup-backdrop", { opacity: 0 }, { duration: 0.4, at: 0.05 }],
      ];
      animate(close).then(() => safeToRemove?.());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per change of presence
  }, [isPresent]);

  // Before the first frame it starts shut (or open, with reduced motion).
  const hidden = !reduce;
  const width = Math.min(420, (fieldWidth || 1280) - 24);
  return (
    <div ref={scope} style={{ display: "contents" }}>
      {/* Dims and blurs the bubbles behind; under the dial, so the dial stays usable. A press on it closes the pop-up (see above). */}
      <div className="dial-popup-backdrop" style={{ ...BACKDROP, opacity: hidden ? 0 : 1 }} aria-hidden />
      <div
        ref={panel}
        role="dialog"
        aria-label={title}
        tabIndex={-1}
        className="dial-popup fixed left-1/2"
        style={{
          bottom,
          width,
          // centred with a margin, not a transform, so nothing fights over the transform
          marginLeft: -width / 2,
          maxHeight: `calc(100vh - ${bottom + 16}px)`,
          boxShadow: hidden ? NO_SHADOW : SHADOW,
          clipPath: hidden ? SHUT : undefined,
        }}
      >
        {/* Soft pink, like the dial it opens from */}
        <div className="dial-popup-facet" />
        <button type="button" onClick={onClose} aria-label={`Close ${title}`} className="dial-popup-close cursor-pointer">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        {/* Scrolls without showing a scrollbar (also hidden for WebKit in globals.css). */}
        <div className="dial-popup-body" style={{ scrollbarWidth: "none", position: "relative" }}>
          {children}
        </div>
      </div>
    </div>
  );
}
