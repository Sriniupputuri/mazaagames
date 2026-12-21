"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { motion, stagger, useAnimate, usePresence, useReducedMotion, type HTMLMotionProps } from "motion/react";

/*
 * A ring of icons in finger holes, like an old telephone dial, centred under the
 * bottom of the screen. Drag it (or scroll over it, or Tab to an icon) to roll it;
 * it snaps to the nearest icon. Used by BubbleActions for the main dial and the
 * genre ring around it.
 */

export interface DialItem {
  key: string;
  label: string;
  icon: ReactNode;
  href?: string;
  onClick?: () => void;
  active?: boolean;
  /** Native tooltip; defaults to the label. */
  title?: string;
  /** For buttons that open something: aria-expanded. */
  expanded?: boolean;
}

interface Props {
  items: DialItem[];
  /** Inner and outer radius of the ring the icons sit in. */
  innerR: number;
  outerR: number;
  /** Height of the dial's centre above the bottom of the screen (negative: below it). */
  centreBottom: number;
  /** Degrees between icons; defaults to spacing them evenly all the way round. */
  step?: number;
  /** Starting turn, in degrees. */
  initialRot?: number;
  /** sessionStorage key that keeps the dial's turn between pages. */
  storageKey?: string;
  className?: string;
  style?: CSSProperties;
  ariaLabel: string;
  /** Motion props for the whole dial (initial / animate / exit / transition), to animate it in and out. */
  motionProps?: Pick<HTMLMotionProps<"div">, "initial" | "animate" | "exit" | "transition">;
  /**
   * Icons pop out of their holes one after another when the dial appears, in a wave out
   * from the middle icon, and sink back in before it goes (inside <AnimatePresence>).
   */
  popIn?: boolean;
}

/** Pointer travel (px) before a press on the dial counts as a drag, not a click. */
const DRAG_PX = 5;
/** Wheel travel per one-icon step. */
const WHEEL_STEP = 60;

export default function RotaryDial({
  items, innerR, outerR, centreBottom, step: stepProp, initialRot = 0, storageKey, className = "", style, ariaLabel, motionProps, popIn = false,
}: Props) {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const [isPresent, safeToRemove] = usePresence();
  const reduce = useReducedMotion();
  const popping = popIn && !reduce;
  useEffect(() => {
    if (!popping) {
      if (!isPresent) safeToRemove?.();
      return;
    }
    if (isPresent)
      animate(".bubble-rotor-pop", { scale: [0, 1], opacity: [0, 1] }, {
        type: "spring", stiffness: 520, damping: 20, delay: stagger(0.045, { from: "center", startDelay: 0.14 }),
      });
    else
      animate(".bubble-rotor-pop", { scale: 0, opacity: 0 }, {
        duration: 0.14, ease: "easeIn", delay: stagger(0.02, { from: "last" }),
      }).then(() => safeToRemove?.());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per change of presence
  }, [isPresent]);

  const step = stepProp ?? 360 / Math.max(1, items.length);
  const [rot, setRot] = useState(initialRot);
  const [dragging, setDragging] = useState(false);
  const rotor = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; a0: number; rot0: number; moved: boolean } | null>(null);
  const justDragged = useRef(false);
  const wheelAcc = useRef(0);

  // Put the dial back where it was left (read after mount: the server render can't see sessionStorage).
  // The icons stay hidden and unanimated until then, so it looks as if the dial never moved.
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    let id = requestAnimationFrame(() => {
      const saved = storageKey ? Number(sessionStorage.getItem(storageKey)) : 0;
      if (saved) setRot(saved);
      id = requestAnimationFrame(() => setRestored(true));
    });
    return () => cancelAnimationFrame(id);
  }, [storageKey]);
  useEffect(() => {
    if (storageKey && restored && !dragging) sessionStorage.setItem(storageKey, String(rot));
  }, [rot, restored, dragging, storageKey]);

  const ringR = (innerR + outerR) / 2;
  // Finger holes: as wide as the ring allows, minus a small rim, and no wider than
  // the gap between neighbours, so they never overlap on a small screen.
  const gap = ringR * step * (Math.PI / 180);
  const size = Math.round(Math.max(26, Math.min((outerR - innerR) * 0.86, 72, gap * 0.92)));
  const snap = (deg: number) => Math.round(deg / step) * step;

  /** Angle of the pointer around the dial's centre, in degrees clockwise from straight up. */
  const angleOf = (x: number, y: number) => {
    const r = rotor.current!.getBoundingClientRect();
    return (Math.atan2(x - (r.left + r.width / 2), -(y - (r.top + r.height / 2))) * 180) / Math.PI;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, a0: angleOf(e.clientX, e.clientY), rot0: rot, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (!d.moved) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < DRAG_PX) return;
      // Only now capture the pointer: capturing on press would turn a plain click on an icon into a click on the dial.
      d.moved = true;
      setDragging(true);
      rotor.current?.setPointerCapture(e.pointerId);
    }
    let delta = angleOf(e.clientX, e.clientY) - d.a0;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    setRot(d.rot0 + delta);
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (d.moved) {
      justDragged.current = true;
      setDragging(false);
      setRot((r) => snap(r));
    }
  };
  // A drag that ends over an icon must not also follow its link.
  const onClickCapture = (e: React.MouseEvent) => {
    if (justDragged.current) {
      justDragged.current = false;
      e.preventDefault();
      e.stopPropagation();
    }
  };

  // Scrolling over the dial rolls it one icon at a time instead of scrolling the page.
  useEffect(() => {
    const el = rotor.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      wheelAcc.current += e.deltaY + e.deltaX;
      if (Math.abs(wheelAcc.current) >= WHEEL_STEP) {
        const dir = Math.sign(wheelAcc.current);
        wheelAcc.current = 0;
        setRot((r) => Math.round(r / step) * step + dir * step);
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [step]);

  // Tabbing to an icon below the screen rolls it up to the top.
  const bringUp = (i: number) => {
    const target = -i * step;
    setRot((r) => r + ((((target - r) % 360) + 540) % 360) - 180);
  };

  const slotStyle = (i: number): CSSProperties => {
    const a = (i * step * Math.PI) / 180;
    return {
      width: size,
      height: size,
      left: outerR + ringR * Math.sin(a) - size / 2,
      top: outerR - ringR * Math.cos(a) - size / 2,
      // Turn back by the dial's rotation so the icon stays upright as it rolls.
      transform: `rotate(${-rot}deg)`,
    };
  };

  return (
    <motion.div
      ref={scope}
      className={`bubble-dial fixed left-1/2 ${className}`}
      // x: centred on the screen; Motion owns the transform, so it can also scale the dial
      style={{ width: outerR * 2, height: outerR * 2, bottom: centreBottom - outerR, x: "-50%", ...style }}
      {...motionProps}
    >
      <div
        ref={rotor}
        role="group"
        aria-label={ariaLabel}
        className={`bubble-rotor absolute inset-0 ${dragging ? "is-dragging" : ""} ${restored ? "" : "no-anim"}`}
        style={{ transform: `rotate(${rot}deg)` }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClickCapture={onClickCapture}
      >
        {items.map((item, i) => {
          // Keyboard focus only: a mouse press also focuses, and must not roll the dial mid-drag.
          const common = {
            onFocus: (e: React.FocusEvent<HTMLElement>) => e.currentTarget.matches(":focus-visible") && bringUp(i),
            draggable: false,
            className: `bubble-action-plain ${item.href ? "" : "cursor-pointer"} ${item.active ? "is-active" : ""}`,
            title: item.title ?? item.label,
            "aria-label": item.label,
          };
          const inner = (
            <>
              {item.icon}
              <span className="bubble-action-label" aria-hidden>{item.label}</span>
            </>
          );
          return (
            <div key={item.key} className="bubble-rotor-slot" style={slotStyle(i)}>
              {/* what popIn animates: its own box, so the icon keeps its hover/active scale */}
              <div className="bubble-rotor-pop" style={popping ? { opacity: 0, transform: "scale(0)" } : undefined}>
              {item.href ? (
                <Link href={item.href} {...common}>{inner}</Link>
              ) : (
                <button type="button" {...common} onClick={item.onClick} aria-pressed={item.expanded === undefined ? item.active : undefined} aria-expanded={item.expanded}>
                  {inner}
                </button>
              )}
              </div>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}
