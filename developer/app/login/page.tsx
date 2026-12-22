"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@iconify/react";
import { useAuth } from "@mazaa/shared/contexts/AuthContext";
import AuthCard from "@mazaa/shared/components/AuthCard";
import { siteUrl } from "@mazaa/shared/lib/urls";

const PERKS = [
  "Upload an HTML5 ZIP, checked automatically",
  "Test on desktop and phone sizes in the QA tool",
  "Talk to moderators right in the submission",
  "Go live under your own studio name",
];

export default function DeveloperLogin() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      // ?next=/some/path returns the developer where they came from (same-site paths only)
      const next = new URLSearchParams(window.location.search).get("next");
      router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : "/");
    }
  }, [loading, user, router]);

  return (
    <div className="dev-studio min-h-screen grid lg:grid-cols-2">
      <div className="flex flex-col px-6 sm:px-12 py-8">
        <a href={siteUrl("/")} className="flex items-center gap-2.5 w-fit" aria-label="Mazaa Games">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/mazaa-games-logo.svg" alt="" className="w-9 h-9" />
          <span className="leading-tight">
            <span className="block font-extrabold">Mazaa Games</span>
            <span className="dev-mono block text-[10px] uppercase tracking-[0.18em]" style={{ color: "var(--dev-accent)" }}>Developers</span>
          </span>
        </a>
        <div className="flex-1 flex items-center justify-center py-10">
          {loading || user ? (
            <div className="w-10 h-10 rounded-full border-4 animate-spin" style={{ borderColor: "var(--p-subtle-2)", borderTopColor: "#ff9800" }} />
          ) : (
            <div className="w-full max-w-md">
              <h1 className="text-3xl font-extrabold tracking-tight text-center mb-6">Welcome, developer</h1>
              <AuthCard />
            </div>
          )}
        </div>
      </div>

      <div className="hidden lg:flex p-4">
        <div
          className="flex-1 rounded-[28px] flex flex-col items-center justify-center text-center px-12"
          style={{ background: "radial-gradient(90% 70% at 50% 0%, rgba(255,152,0,0.45), transparent 70%), linear-gradient(180deg, #2a0d5e 0%, #0b0418 100%)" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/mazaa-games-logo.gif" alt="" className="w-40 h-40 object-contain drop-shadow-[0_12px_30px_rgba(0,0,0,0.45)]" />
          <h2 className="mt-8 text-4xl xl:text-5xl font-extrabold tracking-tight leading-[1.05]">
            You build the game.<br />We bring the players.
          </h2>
          <ul className="dev-mono mt-8 space-y-2.5 text-[13px] text-left" style={{ color: "var(--p-text-2)" }}>
            {PERKS.map((p) => (
              <li key={p} className="flex items-start gap-2">
                <Icon icon="lucide:check" width={15} className="mt-0.5 shrink-0" style={{ color: "var(--dev-accent)" }} /> {p}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
