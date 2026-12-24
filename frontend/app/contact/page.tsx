"use client";

import { useRouter } from "next/navigation";
import { api } from "@mazaa/shared/lib/api";
import Footer from "@/components/Footer";
import { CONTACT_CARDS, SOCIALS } from "@/components/siteContent";

function ExternalIcon() {
  return (
    <svg
      width="14" height="14"
      viewBox="0 0 24 24" fill="none" stroke="currentColor"
      className="inline-block mb-0.5 mr-1 shrink-0"
      strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"
    >
      <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  );
}

export default function ContactPage() {
  const router = useRouter();

  const playRandom = async () => {
    try {
      const games = await api.getGames();
      if (games.length > 0) {
        const pick = games[Math.floor(Math.random() * games.length)];
        router.push(`/games/${pick.slug}`);
      }
    } catch {
      // no games available — stay on the page
    }
  };

  return (
    <div className="relative flex flex-col min-h-screen">

      {/* ── Top bar ── */}
      <header className="relative z-10 flex items-center justify-between px-4 md:px-10 lg:px-16 xl:px-20 py-5">
        {/* spacer — wide enough to clear the fixed 96px logo card */}
        <div className="w-28" />

        {/* Follow us + social icons */}
        <div className={`flex items-center gap-3 ${SOCIALS.length ? "" : "hidden"}`}>
          <span className="text-sm font-bold hidden sm:block" style={{ color: "#fff7ed" }}>
            Follow us
          </span>
          {SOCIALS.map(({ label, href, path }) => (
            <a
              key={label}
              href={href}
              aria-label={label}
              className="w-10 h-10 rounded-full flex items-center justify-center transition-opacity hover:opacity-70"
              style={{ background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.18)" }}
            >
              <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d={path} />
              </svg>
            </a>
          ))}
        </div>
      </header>

      {/* ── Hero ── */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center py-16 px-4 md:px-10 lg:px-16 xl:px-20">
        <div className="w-full max-w-screen-xl mx-auto flex flex-col items-center text-center gap-4">
        <p className="text-base font-bold" style={{ color: "rgba(255,247,237,0.7)" }}>
          We&apos;d love to hear from you
        </p>

        <a
          href="mailto:hello@mazaagames.com"
          className="font-extrabold leading-none tracking-tight hover:opacity-80 transition-opacity"
          style={{
            fontSize: "clamp(36px, 7vw, 96px)",
            color: "#fff7ed",
          }}
        >
          hello@mazaagames.com
        </a>

        {/* ── 4 cards ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-12 w-full text-left">
          {CONTACT_CARDS.map((card) => (
            <div
              key={card.heading}
              className="rounded-2xl p-6 flex flex-col gap-3"
              style={{
                background: "rgba(255,255,255,0.97)",
                boxShadow: "0 4px 24px rgba(0,0,0,0.08)",
              }}
            >
              <p className="font-extrabold text-base" style={{ color: "#160042" }}>
                {card.heading}
              </p>
              <a
                href={card.href}
                className="text-sm font-bold flex items-center hover:underline"
                style={{ color: "#ff9800" }}
              >
                <ExternalIcon />
                {card.label}
              </a>
            </div>
          ))}
        </div>

        {/* ── CTA ── */}
        <div className="mt-20 flex flex-col items-center gap-6">
          <p className="text-lg font-bold" style={{ color: "#fff7ed" }}>
            Ready for the next round?
          </p>
          <button
            onClick={playRandom}
            className="px-10 py-4 rounded-full font-extrabold text-base text-white transition-all duration-200 hover:-translate-y-1 hover:shadow-xl cursor-pointer"
            style={{
              background: "linear-gradient(135deg,#ff9800,#ff2975)",
              boxShadow: "0 4px 20px rgba(255,152,0,0.45)",
            }}
          >
            Play a surprise game
          </button>
        </div>

        </div>{/* end max-w container */}
      </main>

      <Footer />
    </div>
  );
}
