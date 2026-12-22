"use client";

/*
 * TEMPORARY: a page to compare opening animations for the dial pop-ups (Profile, About)
 * side by side. Pick one, and it goes into DialPopup.tsx; then delete this page.
 * Every animation here is Motion (motion.dev).
 */

import { useCallback, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion, stagger, useAnimate, type Variants } from "motion/react";
import FacetBackground from "@mazaa/shared/components/FacetBackground";
import ProfilePanel from "@/components/ProfilePanel";
import AboutPanel from "@/components/AboutPanel";
import DialPopup from "@/components/DialPopup";

type Demo = {
  id: string;
  name: string;
  note: string;
  panel: Variants;
  /** Vertical slats over the panel that flip away (blinds). */
  slats?: boolean;
  /** When the contents start sliding in, in seconds. */
  contentAt: number;
};

const SPRING = { type: "spring", stiffness: 260, damping: 24 } as const;

const DEMOS: Demo[] = [
  {
    id: "spring-rise",
    name: "1. Spring rise",
    note: "Rises from the dial with a soft spring, slightly small to full size.",
    panel: {
      hidden: { opacity: 0, y: 120, scale: 0.92 },
      visible: { opacity: 1, y: 0, scale: 1, transition: SPRING },
      exit: { opacity: 0, y: 120, scale: 0.92, transition: { duration: 0.25, ease: "easeIn" } },
    },
    contentAt: 0.2,
  },
  {
    id: "zoom-blur",
    name: "2. Zoom through + blur",
    note: "Zooms toward you from far behind, going from blurred to sharp.",
    panel: {
      hidden: { opacity: 0, scale: 0.3, filter: "blur(14px)" },
      visible: { opacity: 1, scale: 1, filter: "blur(0px)", transition: { type: "spring", stiffness: 200, damping: 22 } },
      exit: { opacity: 0, scale: 0.3, filter: "blur(14px)", transition: { duration: 0.25, ease: "easeIn" } },
    },
    contentAt: 0.25,
  },
  {
    id: "card-flip",
    name: "3. 3D card flip up",
    note: "Flips up from its bottom edge like a card standing up, with depth.",
    panel: {
      hidden: { opacity: 0, rotateX: 80, transformPerspective: 900 },
      visible: { opacity: 1, rotateX: 0, transformPerspective: 900, transition: { type: "spring", stiffness: 180, damping: 18 } },
      exit: { opacity: 0, rotateX: 80, transformPerspective: 900, transition: { duration: 0.25, ease: "easeIn" } },
    },
    contentAt: 0.3,
  },
  {
    id: "elastic-pop",
    name: "4. Elastic pop",
    note: "Pops out of the logo circle with a bouncy, rubbery overshoot.",
    panel: {
      hidden: { opacity: 0, scale: 0 },
      visible: { opacity: 1, scale: 1, transition: { type: "spring", stiffness: 380, damping: 14 } },
      exit: { opacity: 0, scale: 0, transition: { duration: 0.2, ease: "easeIn" } },
    },
    contentAt: 0.2,
  },
  {
    id: "bottom-sheet",
    name: "5. Bottom sheet",
    note: "Slides straight up from below the screen, like a mobile app sheet.",
    panel: {
      hidden: { y: "110vh" },
      visible: { y: 0, transition: { type: "spring", stiffness: 220, damping: 28 } },
      exit: { y: "110vh", transition: { duration: 0.3, ease: "easeIn" } },
    },
    contentAt: 0.25,
  },
  {
    id: "unroll",
    name: "6. Unroll upward",
    note: "Grows upward from its bottom edge like a scroll or window shade.",
    panel: {
      hidden: { opacity: 0, scaleY: 0 },
      visible: { opacity: 1, scaleY: 1, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } },
      exit: { opacity: 0, scaleY: 0, transition: { duration: 0.25, ease: "easeIn" } },
    },
    contentAt: 0.35,
  },
  {
    id: "swing",
    name: "7. Swing in",
    note: "Swings up from one corner, like a door on a hinge, and settles.",
    panel: {
      hidden: { opacity: 0, rotate: -14, x: -60, y: 60 },
      visible: { opacity: 1, rotate: 0, x: 0, y: 0, transition: { type: "spring", stiffness: 160, damping: 14 } },
      exit: { opacity: 0, rotate: 14, x: 60, y: 60, transition: { duration: 0.25, ease: "easeIn" } },
    },
    contentAt: 0.3,
  },
  {
    id: "blinds",
    name: "8. Blinds",
    note: "Vertical slats flip open left to right like window blinds.",
    panel: {
      hidden: { opacity: 1 },
      visible: { opacity: 1, transition: { when: "beforeChildren" } },
      exit: { opacity: 0, transition: { delay: 0.35, duration: 0.1 } },
    },
    slats: true,
    contentAt: 0.45,
  },
  {
    id: "drop-bounce",
    name: "9. Drop and bounce",
    note: "Drops in from above the screen and bounces on landing.",
    panel: {
      hidden: { y: "-110vh" },
      visible: { y: 0, transition: { type: "spring", stiffness: 300, damping: 15 } },
      exit: { y: "-110vh", transition: { duration: 0.3, ease: "easeIn" } },
    },
    contentAt: 0.35,
  },
  {
    id: "tilt-glass",
    name: "10. Tilt + glass fade",
    note: "Fades up with a slight 3D tilt that straightens, calm and premium.",
    panel: {
      hidden: { opacity: 0, y: 40, rotateX: 18, scale: 0.96, transformPerspective: 1000 },
      visible: { opacity: 1, y: 0, rotateX: 0, scale: 1, transformPerspective: 1000, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
      exit: { opacity: 0, y: 40, rotateX: 18, scale: 0.96, transformPerspective: 1000, transition: { duration: 0.25 } },
    },
    contentAt: 0.2,
  },
  // ── Subtler ones ──
  {
    id: "soft-scale",
    name: "11. Soft scale fade",
    note: "Quick, quiet fade with a tiny scale-up, like macOS / iOS sheets.",
    panel: {
      hidden: { opacity: 0, scale: 0.95 },
      visible: { opacity: 1, scale: 1, transition: { duration: 0.28, ease: [0.16, 1, 0.3, 1] } },
      exit: { opacity: 0, scale: 0.95, transition: { duration: 0.18, ease: "easeIn" } },
    },
    contentAt: 0.1,
  },
  {
    id: "slide-fade",
    name: "12. Slide up + fade",
    note: "Fades in while gliding up a short way. Clean and simple.",
    panel: {
      hidden: { opacity: 0, y: 28 },
      visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } },
      exit: { opacity: 0, y: 28, transition: { duration: 0.2, ease: "easeIn" } },
    },
    contentAt: 0.12,
  },
  {
    id: "from-icon",
    name: "13. Grow from the circle",
    note: "Grows out of the logo circle's top with a calm spring, no bounce.",
    panel: {
      hidden: { opacity: 0, scale: 0.15, y: 40 },
      visible: { opacity: 1, scale: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 30 } },
      exit: { opacity: 0, scale: 0.15, y: 40, transition: { duration: 0.22, ease: "easeIn" } },
    },
    contentAt: 0.18,
  },
  {
    id: "blur-in",
    name: "14. Blur in",
    note: "Comes into focus in place: blurred and faint to sharp. No movement.",
    panel: {
      hidden: { opacity: 0, filter: "blur(10px)" },
      visible: { opacity: 1, filter: "blur(0px)", transition: { duration: 0.4, ease: "easeOut" } },
      exit: { opacity: 0, filter: "blur(10px)", transition: { duration: 0.22, ease: "easeIn" } },
    },
    contentAt: 0.15,
  },
  {
    id: "wipe-up",
    name: "15. Wipe up",
    note: "Revealed from the bottom edge upward, like a curtain rising.",
    panel: {
      hidden: { clipPath: "inset(100% 0% 0% 0% round 28px)" },
      visible: {
        clipPath: "inset(0% 0% 0% 0% round 28px)",
        transition: { duration: 0.5, ease: [0.65, 0, 0.35, 1] },
        transitionEnd: { clipPath: "none" },
      },
      exit: { clipPath: ["inset(0% 0% 0% 0% round 28px)", "inset(100% 0% 0% 0% round 28px)"], transition: { duration: 0.3, ease: "easeIn" } },
    },
    contentAt: 0.3,
  },
  {
    id: "circle-reveal",
    name: "16. Circle reveal",
    note: "A circle opens from the logo circle and uncovers the whole panel.",
    panel: {
      hidden: { clipPath: "circle(0% at 50% 100%)" },
      visible: {
        clipPath: "circle(150% at 50% 100%)",
        transition: { duration: 0.6, ease: [0.65, 0, 0.35, 1] },
        transitionEnd: { clipPath: "none" },
      },
      exit: { clipPath: ["circle(150% at 50% 100%)", "circle(0% at 50% 100%)"], transition: { duration: 0.35, ease: "easeIn" } },
    },
    contentAt: 0.3,
  },
  {
    id: "zoom-out-settle",
    name: "17. Settle in",
    note: "Starts a little too big and settles into place as it fades in. Elegant.",
    panel: {
      hidden: { opacity: 0, scale: 1.08, filter: "blur(4px)" },
      visible: { opacity: 1, scale: 1, filter: "blur(0px)", transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] } },
      exit: { opacity: 0, scale: 1.05, filter: "blur(4px)", transition: { duration: 0.2, ease: "easeIn" } },
    },
    contentAt: 0.15,
  },
  // ── More reveals, in the family of 16 ──
  {
    id: "diamond",
    name: "18. Diamond reveal",
    note: "A diamond opens from the logo circle and uncovers the panel.",
    panel: {
      hidden: { clipPath: "polygon(50% 100%, 50% 100%, 50% 100%, 50% 100%)" },
      visible: {
        clipPath: "polygon(50% -150%, 250% 100%, 50% 350%, -150% 100%)",
        transition: { duration: 0.6, ease: [0.65, 0, 0.35, 1] },
        transitionEnd: { clipPath: "none" },
      },
      exit: { clipPath: ["polygon(50% -150%, 250% 100%, 50% 350%, -150% 100%)", "polygon(50% 100%, 50% 100%, 50% 100%, 50% 100%)"], transition: { duration: 0.3, ease: "easeIn" } },
    },
    contentAt: 0.3,
  },
  {
    id: "oval",
    name: "19. Tall oval reveal",
    note: "Like 16, but a tall oval that rises faster than it widens.",
    panel: {
      hidden: { clipPath: "ellipse(0% 0% at 50% 100%)" },
      visible: {
        clipPath: "ellipse(110% 210% at 50% 100%)",
        transition: { duration: 0.6, ease: [0.65, 0, 0.35, 1] },
        transitionEnd: { clipPath: "none" },
      },
      exit: { clipPath: ["ellipse(110% 210% at 50% 100%)", "ellipse(0% 0% at 50% 100%)"], transition: { duration: 0.3, ease: "easeIn" } },
    },
    contentAt: 0.3,
  },
  {
    id: "doors",
    name: "20. Doors open",
    note: "Opens from the centre line outward, like two sliding doors.",
    panel: {
      hidden: { clipPath: "inset(0% 50% 0% 50% round 28px)" },
      visible: {
        clipPath: "inset(0% 0% 0% 0% round 28px)",
        transition: { duration: 0.5, ease: [0.65, 0, 0.35, 1] },
        transitionEnd: { clipPath: "none" },
      },
      exit: { clipPath: ["inset(0% 0% 0% 0% round 28px)", "inset(0% 50% 0% 50% round 28px)"], transition: { duration: 0.3, ease: "easeIn" } },
    },
    contentAt: 0.25,
  },
  {
    id: "tv-on",
    name: "21. TV switch-on",
    note: "A thin line in the middle opens up and down, like an old TV turning on.",
    panel: {
      hidden: { clipPath: "inset(50% 0% 50% 0% round 28px)" },
      visible: {
        clipPath: "inset(0% 0% 0% 0% round 28px)",
        transition: { duration: 0.45, ease: [0.65, 0, 0.35, 1] },
        transitionEnd: { clipPath: "none" },
      },
      exit: { clipPath: ["inset(0% 0% 0% 0% round 28px)", "inset(50% 0% 50% 0% round 28px)"], transition: { duration: 0.3, ease: "easeIn" } },
    },
    contentAt: 0.25,
  },
  {
    id: "circle-lift",
    name: "22. Circle reveal + lift",
    note: "16 with a gentle rise and scale-up as it opens. Softer.",
    panel: {
      hidden: { clipPath: "circle(0% at 50% 100%)", opacity: 0.6, y: 24, scale: 0.96 },
      visible: {
        clipPath: "circle(150% at 50% 100%)", opacity: 1, y: 0, scale: 1,
        transition: { duration: 0.6, ease: [0.65, 0, 0.35, 1] },
        transitionEnd: { clipPath: "none" },
      },
      exit: { clipPath: ["circle(150% at 50% 100%)", "circle(0% at 50% 100%)"], opacity: 0.6, y: 24, scale: 0.96, transition: { duration: 0.3, ease: "easeIn" } },
    },
    contentAt: 0.3,
  },
  {
    id: "corner",
    name: "23. Corner sweep",
    note: "A circle sweeps in from the top-left corner across the panel.",
    panel: {
      hidden: { clipPath: "circle(0% at 0% 0%)" },
      visible: {
        clipPath: "circle(150% at 0% 0%)",
        transition: { duration: 0.6, ease: [0.65, 0, 0.35, 1] },
        transitionEnd: { clipPath: "none" },
      },
      exit: { clipPath: ["circle(150% at 0% 0%)", "circle(0% at 0% 0%)"], transition: { duration: 0.3, ease: "easeIn" } },
    },
    contentAt: 0.3,
  },
  {
    id: "circle-fast",
    name: "24. Quick circle reveal",
    note: "16, faster and snappier (0.4s).",
    panel: {
      hidden: { clipPath: "circle(0% at 50% 100%)" },
      visible: {
        clipPath: "circle(150% at 50% 100%)",
        transition: { duration: 0.4, ease: [0.33, 1, 0.68, 1] },
        transitionEnd: { clipPath: "none" },
      },
      exit: { clipPath: ["circle(150% at 50% 100%)", "circle(0% at 50% 100%)"], transition: { duration: 0.3, ease: "easeIn" } },
    },
    contentAt: 0.18,
  },
];

const SLATS = 6;
const slat: Variants = {
  hidden: { rotateY: 0 },
  visible: (i: number) => ({ rotateY: 90, transition: { duration: 0.35, delay: i * 0.06, ease: "easeIn" } }),
  exit: (i: number) => ({ rotateY: 0, transition: { duration: 0.25, delay: i * 0.04, ease: "easeOut" } }),
};

/** Where the pop-up sits: just above the logo circle at the bottom. */
const LOGO_R = 90;
const BOTTOM = LOGO_R + 30;

export default function AnimationDemoPage() {
  const [active, setActive] = useState<string | null>(null);
  const [run, setRun] = useState(0);
  const [content, setContent] = useState<"profile" | "about">("profile");

  const close = useCallback(() => setActive(null), []);
  const play = (id: string) => {
    setActive(id);
    setRun((n) => n + 1);
  };
  const demo = DEMOS.find((d) => d.id === active);
  const body = content === "about" ? <AboutPanel /> : <ProfilePanel onClose={close} />;

  return (
    <div className="relative z-10 min-h-screen p-4 md:p-8">
      {/* The choices */}
      <div
        className="relative z-[64] max-w-xs rounded-2xl p-4 space-y-2 overflow-y-auto"
        style={{
          background: "rgba(255,255,255,0.92)",
          boxShadow: "0 10px 30px rgba(40,10,100,0.2)",
          maxHeight: "calc(100vh - 4rem)",
          scrollbarWidth: "thin",
        }}
      >
        <h1 className="text-lg font-extrabold" style={{ color: "#160042" }}>Pop-up animations</h1>
        <p className="text-xs font-semibold" style={{ color: "rgba(22,0,66,0.6)" }}>
          Click one to play it. Click it again (or ✕, Escape, outside) to see it close.
        </p>
        <div className="flex gap-2 pb-1">
          {(["profile", "about"] as const).map((c) => (
            <button key={c} type="button" onClick={() => setContent(c)} className={`dial-popup-btn flex-1 capitalize ${content === c ? "is-primary" : ""}`}>
              {c}
            </button>
          ))}
        </div>
        {DEMOS.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => (active === d.id ? close() : play(d.id))}
            className="block w-full text-left rounded-xl px-3 py-2 cursor-pointer transition-colors"
            style={{
              background: active === d.id ? "linear-gradient(135deg,#ff9800,#ff2975)" : "rgba(255,152,0,0.07)",
              color: active === d.id ? "#fff" : "#160042",
            }}
          >
            <span className="block text-sm font-extrabold">{d.name}</span>
            <span className="block text-[11px] font-semibold opacity-75">{d.note}</span>
          </button>
        ))}
        <button
          type="button"
          onClick={() => (active === "current" ? close() : play("current"))}
          className="block w-full text-left rounded-xl px-3 py-2 cursor-pointer"
          style={{
            background: active === "current" ? "linear-gradient(135deg,#ff9800,#ff2975)" : "rgba(0,0,0,0.05)",
            color: active === "current" ? "#fff" : "#160042",
          }}
        >
          <span className="block text-sm font-extrabold">Current: circle reveal (16)</span>
          <span className="block text-[11px] font-semibold opacity-75">What the dial uses now: the real component, for comparison.</span>
        </button>
      </div>

      {/* A stand-in for the logo circle at the bottom of the bubbles page */}
      <div
        className="fixed left-1/2 z-[60] flex items-center justify-center rounded-full font-extrabold gradient-text"
        style={{
          width: LOGO_R * 2,
          height: LOGO_R * 2,
          bottom: -LOGO_R * 0.6,
          marginLeft: -LOGO_R,
          fontSize: 26,
          background: "radial-gradient(circle at 38% 22%, #fffdf9 0%, #fbeee0 45%, #f1d9bf 100%)",
          boxShadow: "0 -10px 40px rgba(40,10,100,0.28)",
        }}
      >
        <span style={{ marginTop: -LOGO_R * 0.6, filter: "drop-shadow(1px 2px 0px rgba(22,0,66,1))" }}>Mazaa Games</span>
      </div>

      <AnimatePresence mode="wait">
        {active === "current" && (
          <DialPopup key={`current-${run}`} bottom={BOTTOM} fieldWidth={1280} title="Demo" onClose={close}>
            {body}
          </DialPopup>
        )}
        {demo && (
          <DemoPopup key={`${demo.id}-${run}`} demo={demo} onClose={close}>
            {body}
          </DemoPopup>
        )}
      </AnimatePresence>
    </div>
  );
}

const BACKDROP: CSSProperties = {
  position: "fixed",
  inset: 0,
  zIndex: 57,
  background: "radial-gradient(ellipse at 50% 100%, rgba(40,10,100,0.35) 0%, rgba(15,23,42,0.45) 70%)",
  backdropFilter: "blur(6px)",
  WebkitBackdropFilter: "blur(6px)",
};

/** The panel's width: as on the bubbles page, at most 420px and 12px clear of each screen edge. */
const WIDTH = "min(420px, 100vw - 24px)";

function DemoPopup({ demo, onClose, children }: { demo: Demo; onClose: () => void; children: ReactNode }) {
  const [scope, animate] = useAnimate<HTMLDivElement>();

  // The contents slide in one after another, once the panel is (mostly) open.
  useEffect(() => {
    animate(".dial-popup-body > * > *", { opacity: [0, 1], y: [14, 0] }, {
      duration: 0.4, ease: [0.22, 1, 0.36, 1], delay: stagger(0.05, { startDelay: demo.contentAt }),
    });
  }, [animate, demo.contentAt]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <>
      <motion.div
        style={BACKDROP}
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { duration: 0.3 } }}
        exit={{ opacity: 0, transition: { duration: 0.3 } }}
      />
      <motion.div
        ref={scope}
        role="dialog"
        aria-label="Demo"
        className="dial-popup fixed"
        style={{
          left: "50%",
          marginLeft: `calc(${WIDTH} / -2)`,
          bottom: BOTTOM,
          width: WIDTH,
          maxHeight: `calc(100vh - ${BOTTOM + 16}px)`,
          boxShadow: "0 20px 50px rgba(40,10,100, 0.3)",
          transformOrigin: demo.id === "swing" ? "0% 100%" : "50% 100%",
        }}
        variants={demo.panel}
        initial="hidden"
        animate="visible"
        exit="exit"
      >
        <div className="dial-popup-facet">
          <FacetBackground />
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="dial-popup-close cursor-pointer">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        <div className="dial-popup-body" style={{ scrollbarWidth: "none", position: "relative" }}>
          {children}
        </div>

        {demo.slats && (
          <div className="absolute inset-0 flex pointer-events-none" style={{ zIndex: 5, borderRadius: "inherit", overflow: "hidden", perspective: 900 }}>
            {Array.from({ length: SLATS }, (_, i) => (
              <motion.div
                key={i}
                custom={i}
                variants={slat}
                className="h-full"
                style={{
                  width: `${100 / SLATS}%`,
                  background: "linear-gradient(90deg, #ffe3cc, #fff4ec 50%, #ffcc80)",
                  transformOrigin: "0% 50%",
                  boxShadow: "inset -2px 0 4px rgba(40,10,100,0.15)",
                }}
              />
            ))}
          </div>
        )}
      </motion.div>
    </>
  );
}
