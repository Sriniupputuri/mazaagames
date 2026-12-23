"use client";

import { Suspense, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Icon } from "@iconify/react";
import { useAuth } from "@mazaa/shared/contexts/AuthContext";
import AuthCard from "@mazaa/shared/components/AuthCard";
import PortalLogo from "@/components/PortalLogo";
import { siteUrl } from "@mazaa/shared/lib/urls";

const PERKS = [
  "Upload an HTML5 ZIP, checked automatically",
  "Test on desktop and phone sizes in the QA tool",
  "Talk to moderators right in the submission",
  "Go live under your own studio name",
];

/** Opens on "Sign Up" for /login?mode=signup, otherwise on "Log in" */
function LoginForm() {
  const signUp = useSearchParams().get("mode") === "signup";
  return <AuthCard initialMode={signUp ? "register" : "login"} />;
}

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
    <div className="dev-studio min-h-dvh grid lg:grid-cols-2">
      <div className="flex flex-col px-6 sm:px-12 py-6 sm:py-8 [@media(max-height:44rem)]:py-3">
        <a href={siteUrl("/")} className="w-fit" aria-label="Mazaa Games">
          <PortalLogo className="w-36 [@media(max-height:44rem)]:w-24" />
        </a>
        <div className="flex-1 flex items-center justify-center py-2 [@media(max-height:44rem)]:py-2">
          {loading || user ? (
            <div className="w-10 h-10 rounded-full border-4 animate-spin" style={{ borderColor: "var(--p-subtle-2)", borderTopColor: "#ff9800" }} />
          ) : (
            <Suspense>
              <LoginForm />
            </Suspense>
          )}
        </div>
        <Link href="/guidelines" className="w-fit mx-auto text-sm underline" style={{ color: "var(--p-text-3)" }}>Developer guidelines</Link>
      </div>

      <div className="hidden lg:flex p-4">
        <div
          className="flex-1 rounded-[28px] flex flex-col items-center justify-center text-center px-12"
          style={{ background: "radial-gradient(90% 70% at 50% 0%, rgba(255,152,0,0.45), transparent 70%), rgba(110,70,190,0.35)", border: "1px solid rgba(255,255,255,0.15)" }}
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
