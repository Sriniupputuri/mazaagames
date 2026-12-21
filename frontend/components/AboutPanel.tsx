import Link from "next/link";

/* About Mazaa Games: the copy is shared by the /about page and the pop-up over the logo bubble. */

export const ABOUT_STATS = [
  { value: "Hundreds", label: "of free games" },
  { value: "0", label: "downloads required" },
  { value: "24/7", label: "instant play" },
];

export const ABOUT_STORY =
  "Mazaa Games started with a simple frustration: too many games ask you to download something, create an account, or sit through ads before you can even see if you like them. We wanted to build the opposite — a place where you can browse, click, and play in seconds. Today we host a growing library of browser games across action, puzzle, racing, sports and more, all playable instantly from any device.";

export const ABOUT_VALUES = [
  {
    heading: "Play instantly",
    body: "No installs, no sign-up walls, no waiting. Click a game and you're playing in seconds, right in your browser.",
  },
  {
    heading: "Something for everyone",
    body: "Action, puzzle, racing, sports and more — we curate a wide mix of genres so there's always something to jump into.",
  },
  {
    heading: "Support real developers",
    body: "Every game belongs to the studio or creator who built it. We showcase their work and help players discover it.",
  },
  {
    heading: "Built for the web",
    body: "Mazaa Games is fast, lightweight, and works across desktop and mobile browsers alike.",
  },
];

export const ABOUT_EMAIL = "hello@mazaagames.com";

/** Compact About, for the pop-up over the logo bubble. */
export default function AboutPanel() {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-extrabold pr-8" style={{ color: "#160042" }}>About Mazaa Games</h2>

      <div className="grid grid-cols-3 gap-2">
        {ABOUT_STATS.map((s) => (
          <div key={s.label} className="dial-popup-card text-center px-1 py-2">
            <p className="text-base font-extrabold leading-tight" style={{ color: "#ff9800" }}>{s.value}</p>
            <p className="text-[10px] font-bold mt-0.5" style={{ color: "rgba(22,0,66,0.6)" }}>{s.label}</p>
          </div>
        ))}
      </div>

      <div className="dial-popup-card p-3">
        <p className="text-sm font-extrabold mb-1" style={{ color: "#160042" }}>Our story</p>
        <p className="text-xs font-medium leading-relaxed" style={{ color: "rgba(22,0,66,0.75)" }}>{ABOUT_STORY}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {ABOUT_VALUES.map((v) => (
          <div key={v.heading} className="dial-popup-card p-3">
            <p className="text-sm font-extrabold mb-1" style={{ color: "#160042" }}>{v.heading}</p>
            <p className="text-xs font-medium leading-relaxed" style={{ color: "rgba(22,0,66,0.7)" }}>{v.body}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <a href={`mailto:${ABOUT_EMAIL}`} className="dial-popup-btn is-primary">{ABOUT_EMAIL}</a>
        <Link href="/about" className="dial-popup-btn ml-auto">Full page</Link>
      </div>
    </div>
  );
}
