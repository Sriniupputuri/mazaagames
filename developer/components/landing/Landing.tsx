import Link from "next/link";
import { Icon } from "@iconify/react";
import { DEVELOPER_SHARE_PERCENT, MIN_PAYOUT_USD } from "@mazaa/shared/data/earnings";
import { siteUrl } from "@mazaa/shared/lib/urls";
import GameStack from "./GameStack";
import Gem from "./Gem";
import Room, { FloatingGem } from "./Room";

/*
 * What visitors without an account see at "/". Only things that are true today: no player
 * numbers or quotes until there are real ones.
 */

const WRAP = "max-w-[80rem] mx-auto px-5 sm:px-10";
const H2 = "text-4xl sm:text-5xl font-black tracking-tight leading-[1.08] text-balance";
const BUTTON = "inline-flex items-center justify-center h-14 px-9 rounded-full text-lg font-extrabold bg-[#160042] text-white shadow-[0_10px_24px_rgba(22,0,66,0.3)] transition-[transform,background-color] hover:bg-[#33107a] active:scale-[0.97]";

const GEMS: FloatingGem[] = [
  { color: "pink", at: "left-[38%] top-[13%]", size: 6.5, tilt: -28, show: "hidden lg:block" },
  { color: "purple", at: "left-[24%] top-[11%]", size: 5, tilt: 16, blur: 5, show: "hidden lg:block" },
  { color: "gold", at: "left-[-6rem] top-[58%]", size: 9, tilt: 24, blur: 9, show: "hidden lg:block" },
  { color: "purple", at: "left-[43%] top-[60%]", size: 7, tilt: 34, show: "hidden xl:block" },
  { color: "pink", at: "left-[23%] top-[80%]", size: 7.5, tilt: 22 },
  { color: "gold", at: "left-[52%] top-[31%]", size: 4.5, tilt: 40, blur: 4, show: "hidden lg:block" },
  { color: "gold", at: "right-[4%] top-[73%]", size: 7.5, tilt: -38 },
  { color: "pink", at: "right-[-1.5rem] top-[24%]", size: 7, tilt: 12, blur: 7, show: "hidden lg:block" },
];

const STEPS = [
  { title: "Upload your ZIP", body: "Export your HTML5 game and drop it in. Automatic checks tell you right away what to fix.", tilt: "-rotate-2" },
  { title: "Test it", body: "Play it on desktop and phone sizes in the QA tool, which records errors, failed files and frame rate.", tilt: "rotate-1" },
  { title: "Talk to a moderator", body: "A person plays your game and answers in your submission's messages.", tilt: "-rotate-1" },
  { title: "Go live", body: "Your game is published on Mazaa Games under your own studio name.", tilt: "rotate-2" },
];

// A sample result, with labels from the real build check (backend/src/utils/buildCheck.ts)
const CHECKS = [
  { ok: true, label: "index.html at the ZIP root", note: "Found at the root of the archive." },
  { ok: true, label: "Relative asset paths", note: "All local assets use relative paths." },
  { ok: true, label: "Referenced files exist", note: "Every file referenced in HTML is present." },
  { ok: false, label: "Build size", note: "Build is 124.0 MB. Large builds load slowly on mobile." },
];

/** next: the page to continue to after signing in */
export default function Landing({ next = "/" }: { next?: string }) {
  const after = next === "/" ? "" : `&next=${encodeURIComponent(next)}`;
  return (
    <div className="landing bg-[#ffb52e] text-[#160042] overflow-x-clip">
      {/* ── Hero: the corner of a room, with crystals floating in it ── */}
      {/* Clipped at the sides only: crystals and cards may hang over the next section */}
      <section className="relative z-10 isolate overflow-x-clip lg:min-h-[max(100svh,44rem)] flex flex-col">
        <Room gems={GEMS} />

        <header className="w-full px-5 sm:px-10 pt-6 sm:pt-9 flex items-center justify-between gap-3">
          <span className="flex flex-col w-36 sm:w-52">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/mazaa-games-full-logo.gif" alt="Mazaa Games" width={1500} height={500} fetchPriority="high" draggable={false} className="w-full h-auto select-none" />
            {/* Moved in and up by the empty edges inside the logo file, to end where the logo ends */}
            <span className="self-end pr-2 sm:pr-3 -mt-1 sm:-mt-2 text-sm sm:text-lg leading-tight font-extrabold whitespace-nowrap">for Developers</span>
          </span>
          <nav className="flex items-center gap-4 sm:gap-8 text-[15px] sm:text-lg font-extrabold">
            <Link href="/guidelines" className="inline-flex items-center gap-2 py-2 hover:underline underline-offset-4 decoration-2">
              <Icon icon="lucide:book-open" className="hidden sm:block w-5 h-5" aria-hidden /> Guidelines
            </Link>
            <Link href={after ? `/login?${after.slice(1)}` : "/login"} className="inline-flex items-center gap-2 py-2 hover:underline underline-offset-4 decoration-2">
              <Icon icon="lucide:log-in" className="hidden sm:block w-5 h-5" aria-hidden /> Sign in
            </Link>
          </nav>
        </header>

        <div className="flex-1 w-full max-w-[100rem] mx-auto px-5 sm:px-10 xl:px-20 pt-14 pb-28 lg:py-10 grid lg:grid-cols-[1.25fr_1fr] gap-20 lg:gap-12 items-center">
          <div>
            <h1 className="text-5xl sm:text-6xl xl:text-7xl font-black tracking-tight leading-[1.03] text-balance">You build the game. We bring the players.</h1>
            <p className="mt-6 max-w-[34rem] text-lg sm:text-[1.4rem] leading-relaxed font-semibold">
              Publish your HTML5 game on Mazaa Games for free, and keep {DEVELOPER_SHARE_PERCENT}% of the ad revenue from its page.
            </p>
            <Link href={`/login?mode=signup${after}`} className={`${BUTTON} mt-8`}>Get started</Link>
          </div>
          <div className="w-[62%] max-w-[17rem] lg:w-[min(24rem,48svh)] lg:max-w-none mx-auto lg:translate-y-[6%]">
            <GameStack />
          </div>
        </div>
      </section>

      {/* ── Steps, on the room's floor ── */}
      <section className="bg-[#dcc7ff] pt-14 pb-24 sm:pb-32">
        <div className={WRAP}>
          <h2 className={H2}>From ZIP file to live game</h2>
          <ol className="mt-12 grid sm:grid-cols-2 xl:grid-cols-4 gap-6">
            {STEPS.map((s, i) => (
              <li key={s.title} className={`bg-white rounded-2xl p-6 shadow-[0_14px_30px_rgba(61,26,138,0.18)] ${s.tilt}`}>
                <p className="text-5xl font-black text-[#ff2975]" aria-hidden>{i + 1}</p>
                <h3 className="mt-3 text-xl font-black">{s.title}</h3>
                <p className="mt-2 font-semibold leading-relaxed text-[#160042]/80">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Checks ── */}
      <section className="landing-slope bg-[#fff6e3] py-24 sm:py-32">
        <div className={`${WRAP} grid lg:grid-cols-2 gap-12 lg:gap-20 items-center`}>
          <div>
            <h2 className={H2}>Find the problems before players do</h2>
            <p className="mt-5 text-lg sm:text-xl leading-relaxed font-semibold text-[#160042]/80">
              Every build is checked the moment you upload it: missing files, broken paths, size and more. You see what passed, what to improve and why.
            </p>
            <Link href="/guidelines" className="mt-7 inline-flex items-center gap-2 text-lg font-extrabold underline underline-offset-4 decoration-2 decoration-[#ff2975]">
              Read the guidelines <Icon icon="lucide:arrow-right" className="w-5 h-5" aria-hidden />
            </Link>
          </div>
          <figure className="bg-white rounded-3xl p-5 sm:p-7 rotate-1 shadow-[0_24px_60px_rgba(140,80,0,0.2)]">
            <figcaption className="text-lg font-black">Example build check</figcaption>
            <ul className="mt-4 space-y-3">
              {CHECKS.map((c) => (
                <li key={c.label} className="flex gap-3.5 rounded-xl p-3.5" style={{ background: c.ok ? "#e9f9ee" : "#fff0cf" }}>
                  <Icon icon={c.ok ? "lucide:circle-check" : "lucide:triangle-alert"} className="w-6 h-6 shrink-0" style={{ color: c.ok ? "#12813c" : "#9a5b00" }} aria-hidden />
                  <div>
                    <p className="font-extrabold">{c.label}</p>
                    <p className="text-[15px] font-semibold text-[#160042]/75">{c.note}</p>
                  </div>
                </li>
              ))}
            </ul>
          </figure>
        </div>
      </section>

      {/* ── Earnings ── */}
      <section className="landing-slope relative isolate overflow-hidden bg-[#ff6b9f] py-28 sm:py-36">
        <div className="absolute -z-10 right-[4%] top-[16%] w-24 sm:w-36 rotate-[18deg]" aria-hidden><div className="landing-float"><Gem color="gold" /></div></div>
        <div className="absolute -z-10 right-[19%] bottom-[10%] w-20 -rotate-[30deg] hidden lg:block" aria-hidden><div className="landing-float" style={{ animationDelay: "-4s" }}><Gem color="purple" /></div></div>
        <div className={`${WRAP} grid lg:grid-cols-[auto_1fr] gap-x-16 gap-y-6 items-center`}>
          <p className="text-[7rem] sm:text-[12rem] font-black tracking-tighter leading-none">{DEVELOPER_SHARE_PERCENT}%</p>
          <div className="max-w-[34rem]">
            <h2 className={H2}>of the ad revenue is yours</h2>
            <p className="mt-5 text-lg sm:text-xl leading-relaxed font-semibold">
              You get half of the net revenue from the ads on your game&apos;s page. See every month and every payout in the portal. Payouts are monthly, from ${MIN_PAYOUT_USD}.
            </p>
            <Link href="/guidelines#earnings" className="mt-7 inline-flex items-center gap-2 text-lg font-extrabold underline underline-offset-4 decoration-2">
              How earnings work <Icon icon="lucide:arrow-right" className="w-5 h-5" aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Last call and footer ── */}
      <section className="landing-slope bg-[#ffb52e] pt-28 sm:pt-36">
        <div className={`${WRAP} text-center`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/mazaa-games-logo.svg" alt="" className="w-32 h-32 mx-auto" />
          <h2 className={`${H2} mt-5`}>Your game could be next</h2>
          <Link href={`/login?mode=signup${after}`} className={`${BUTTON} mt-8`}>Get started</Link>
        </div>
        <footer className={`${WRAP} mt-24 pb-10 flex flex-wrap justify-center sm:justify-between gap-x-8 gap-y-3 font-bold`}>
          <p>© Mazaa Games, {new Date().getFullYear()}</p>
          <div className="flex flex-wrap justify-center gap-x-7 gap-y-2">
            <Link href="/guidelines" className="hover:underline">Guidelines</Link>
            <a href={siteUrl("/")} className="hover:underline">Play games</a>
            <a href={siteUrl("/privacy")} className="hover:underline">Privacy</a>
            <a href="mailto:hello@mazaagames.com" className="hover:underline">hello@mazaagames.com</a>
          </div>
        </footer>
      </section>
    </div>
  );
}
