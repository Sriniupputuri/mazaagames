"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import GameImage from "@/components/GameImage";
import { Icon } from "@iconify/react";
import { useAuth } from "@mazaa/shared/contexts/AuthContext";
import { api } from "@mazaa/shared/lib/api";
import FacetBackground from "@mazaa/shared/components/FacetBackground";
import GoogleSignInButton from "@mazaa/shared/components/GoogleSignInButton";
import FacebookSignInButton from "@mazaa/shared/components/FacebookSignInButton";
import DiscordSignInButton from "@mazaa/shared/components/DiscordSignInButton";

/*
 * The sign-in card, in the pop-up (AuthModal) and on /login: the providers first, email and
 * password behind "Use email instead". A provider without its ID in .env hides its own button.
 */

const PILL = "w-full h-14 flex items-center justify-center gap-3 rounded-full text-base sm:text-lg font-bold cursor-pointer transition focus-visible:outline-2 focus-visible:outline-offset-2";
const GLASS_PILL = `${PILL} bg-white/15 hover:bg-white/25 border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] text-white`;
// On the text itself: the provider buttons reset their own font
const NAME = "text-base sm:text-lg font-bold";
const INPUT = "glass-field w-full h-13 px-5 rounded-full bg-white/15 border border-white/20 text-base font-semibold text-white placeholder-white/70 outline-none focus:border-[#ff9800]";

/** Position of each picture in the fan, back to front: how far it is from the middle, and which side */
const FAN = [-3, 3, -2, 2, -1, 1];

/** The M logo in front of a fan of game pictures */
function LogoFan() {
  const [pictures, setPictures] = useState<string[]>([]);

  useEffect(() => {
    api
      .getGames()
      .then((games) => setPictures([...new Set(games.map((g) => g.thumbnail))].slice(0, FAN.length)))
      .catch(() => {}); // plain tiles then
  }, []);

  return (
    <div className="relative h-36 w-full" aria-hidden>
      {FAN.map((step, i) => (
        <div
          key={step}
          className="absolute left-1/2 top-3 w-24 h-28 -ml-12 rounded-2xl overflow-hidden bg-[#5b32a8] shadow-lg origin-[50%_130%]"
          style={{ transform: `translateX(${step * 1.3}rem) rotate(${step * 11}deg) scale(${1 - Math.abs(step) * 0.07})` }}
        >
          {pictures[i] && <GameImage src={pictures[i]} alt="" sizes="7rem" />}
        </div>
      ))}
      <div className="absolute left-1/2 top-0 w-32 h-32 -ml-16 rounded-3xl flex items-center justify-center bg-[rgba(110,70,190,0.45)] backdrop-blur-md border border-white/25 shadow-2xl">
        <Image src="/brand/mazaa-games-logo.webp" alt="" width={320} height={320} unoptimized className="w-28 h-28" />
      </div>
    </div>
  );
}

export default function SignInCard({ onDone }: { onDone?: () => void }) {
  const { login, register, googleLogin, facebookLogin, discordLogin } = useAuth();
  const [view, setView] = useState<"providers" | "login" | "register">("providers");
  const [form, setForm] = useState({ username: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const show = (next: typeof view) => {
    setView(next);
    setError("");
  };

  const run = async (signIn: () => Promise<void>) => {
    setError("");
    setLoading(true);
    try {
      await signIn();
      onDone?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (view === "register" && form.password !== form.confirm) {
      setError("Passwords do not match");
      return;
    }
    run(() => (view === "register" ? register(form.username, form.email, form.password) : login(form.email, form.password)));
  };

  const field = (key: keyof typeof form, label: string, type: string, autoComplete: string) => (
    <input
      type={type}
      placeholder={label}
      aria-label={label}
      autoComplete={autoComplete}
      value={form[key]}
      onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
      required
      className={INPUT}
    />
  );

  return (
    <div className="relative isolate overflow-hidden w-full px-5 sm:px-8 pt-12 pb-8 rounded-3xl bg-[rgba(110,70,190,0.35)] backdrop-blur-2xl backdrop-saturate-150 border border-white/25 shadow-[0_2px_10px_rgba(10,0,35,0.4),inset_0_1px_0_rgba(255,255,255,0.35)] text-center">
      {/* Frosted glass (the page shows through, blurred) with the site's own background faintly in it:
          purple facets with soft orange and pink glows, and a shine from the top left */}
      <div className="absolute inset-0 -z-10" aria-hidden>
        <FacetBackground night className="opacity-45" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_0%_0%,rgba(255,167,38,0.14),transparent_55%),radial-gradient(circle_at_100%_100%,rgba(255,41,117,0.14),transparent_55%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.18)_0%,rgba(255,255,255,0.04)_35%,transparent_60%)]" />
      </div>
      <LogoFan />

      <h2 className="mt-6 text-2xl sm:text-3xl font-extrabold text-white">
        {view === "register" ? "Create your account" : "Welcome to Mazaa Games"}
      </h2>
      <p className="mt-2 mb-7 text-sm font-medium text-white/70 text-balance">
        Join Mazaa Games to keep your gaming journey in one place
      </p>

      {view === "providers" ? (
        <div className={`space-y-3 ${loading ? "opacity-60 pointer-events-none" : ""}`} aria-busy={loading}>
          <GoogleSignInButton onToken={(token) => run(() => googleLogin(token))} className={`${PILL} bg-white hover:bg-white/90 text-[#160042]`}>
            <Icon icon="logos:google-icon" className="w-6 h-6" aria-hidden />
            <span className={NAME}>Sign in with Google</span>
          </GoogleSignInButton>
          <FacebookSignInButton onToken={(token) => run(() => facebookLogin(token))} onError={setError} className={GLASS_PILL}>
            <Icon icon="logos:facebook" className="w-6 h-6" aria-hidden />
            <span className={NAME}>Sign in with Facebook</span>
          </FacebookSignInButton>
          <DiscordSignInButton onToken={(code, redirectUri) => run(() => discordLogin(code, redirectUri))} className={GLASS_PILL}>
            <Icon icon="logos:discord-icon" className="w-6 h-6" aria-hidden />
            <span className={NAME}>Sign in with Discord</span>
          </DiscordSignInButton>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          {view === "register" && field("username", "Username", "text", "username")}
          {field("email", "Email", "email", "email")}
          {field("password", "Password", "password", view === "register" ? "new-password" : "current-password")}
          {view === "register" && field("confirm", "Confirm password", "password", "new-password")}
          <button type="submit" disabled={loading} className={`${PILL} bg-[#ff9800] text-[#160042] hover:brightness-110 disabled:opacity-60`}>
            {loading ? "Please wait…" : view === "register" ? "Create account" : "Sign in"}
          </button>
        </form>
      )}

      {error && <p role="alert" className="mt-4 text-sm font-semibold text-[#ff9db8]">{error}</p>}

      <div className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm font-bold text-white/70">
        {view === "providers" ? (
          <button type="button" onClick={() => show("login")} className="py-1.5 hover:text-white cursor-pointer">Use email instead</button>
        ) : (
          <>
            <button type="button" onClick={() => show(view === "login" ? "register" : "login")} className="py-1.5 hover:text-white cursor-pointer">
              {view === "login" ? "New here? Create an account" : "Have an account? Sign in"}
            </button>
            <button type="button" onClick={() => show("providers")} className="py-1.5 hover:text-white cursor-pointer">Other ways to sign in</button>
          </>
        )}
      </div>
    </div>
  );
}
