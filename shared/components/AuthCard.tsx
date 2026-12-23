"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@iconify/react";
import { useAuth } from "../contexts/AuthContext";
import GoogleSignInButton from "./GoogleSignInButton";
import FacebookSignInButton from "./FacebookSignInButton";
import DiscordSignInButton from "./DiscordSignInButton";

type Mode = "login" | "register";

const HAS_GOOGLE = !!process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const HAS_FACEBOOK = !!process.env.NEXT_PUBLIC_FACEBOOK_APP_ID;
const HAS_DISCORD = !!process.env.NEXT_PUBLIC_DISCORD_CLIENT_ID;

// Class names are written out in full: Tailwind cannot see names put together from variables
const INPUT = `glass-field w-full h-14 [@media(max-height:44rem)]:h-12 px-4 rounded-2xl text-base text-white placeholder:text-white/50 bg-white/10 border border-white/25 outline-none transition-colors focus:border-[#ff9800]`;
const PILL = `w-full h-14 [@media(max-height:44rem)]:h-12 rounded-full flex items-center justify-center gap-2.5 text-base font-bold cursor-pointer transition-opacity hover:opacity-90`;
const SMALL_PILL = "flex-1 h-11 rounded-full flex items-center justify-center gap-2 text-sm font-bold text-white bg-white/10 border border-white/15 cursor-pointer transition-colors hover:bg-white/15";

/**
 * Sign-in and sign-up form of the developer portal, on its dark background. It asks for the email first
 * and shows the other fields after that. Kept short, so the page fits the screen without scrolling.
 */
export default function AuthCard({ initialMode = "login" }: { initialMode?: Mode }) {
  const { login, register, googleLogin, facebookLogin, discordLogin } = useAuth();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [emailDone, setEmailDone] = useState(false);
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const nextField = useRef<HTMLInputElement>(null);

  const set = (key: string, val: string) => setForm((f) => ({ ...f, [key]: val }));

  useEffect(() => {
    if (emailDone) nextField.current?.focus();
  }, [emailDone]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!emailDone) {
      setEmailDone(true);
      return;
    }
    setLoading(true);
    try {
      if (mode === "login") {
        await login(form.email, form.password);
      } else {
        await register(form.username, form.email, form.password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleCredential = async (credential: string) => {
    setError("");
    setLoading(true);
    try {
      await googleLogin(credential);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in failed");
    } finally {
      setLoading(false);
    }
  };

  const handleFacebookToken = async (accessToken: string) => {
    setError("");
    setLoading(true);
    try {
      await facebookLogin(accessToken);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Facebook sign-in failed");
    } finally {
      setLoading(false);
    }
  };

  const handleDiscordCode = async (code: string, redirectUri: string) => {
    setError("");
    setLoading(true);
    try {
      await discordLogin(code, redirectUri);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Discord sign-in failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto text-white">
      <h1 className={`text-3xl font-extrabold tracking-tight text-center mb-8 [@media(max-height:44rem)]:mb-3 [@media(max-height:44rem)]:text-2xl`}>
        {mode === "login" ? "Welcome back" : "Welcome to Mazaa Games"}
      </h1>

      <form onSubmit={handleSubmit}>
        <div className="space-y-3">
          <input
            type="email"
            aria-label="Email"
            placeholder="Enter your email"
            autoComplete="email"
            value={form.email}
            onChange={(e) => set("email", e.target.value)}
            required
            className={INPUT}
          />
          {emailDone && mode === "register" && (
            <input
              ref={nextField}
              type="text"
              aria-label="Username"
              placeholder="Choose a username"
              autoComplete="username"
              minLength={3}
              maxLength={20}
              value={form.username}
              onChange={(e) => set("username", e.target.value)}
              required
              className={INPUT}
            />
          )}
          {emailDone && (
            <div className="relative">
              <input
                ref={mode === "login" ? nextField : undefined}
                type={showPassword ? "text" : "password"}
                aria-label="Password"
                placeholder={mode === "login" ? "Enter your password" : "Choose a password (6 or more characters)"}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                minLength={mode === "register" ? 6 : undefined}
                value={form.password}
                onChange={(e) => set("password", e.target.value)}
                required
                className={`${INPUT} pr-12`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-white/60 hover:text-white cursor-pointer"
              >
                <Icon icon={showPassword ? "lucide:eye-off" : "lucide:eye"} width={18} />
              </button>
            </div>
          )}
        </div>

        {error && <p role="alert" className="mt-3 text-sm text-center font-semibold text-[#ff8a8a]">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className={`${PILL} ${emailDone ? "mt-5" : "mt-8"} [@media(max-height:44rem)]:mt-4 bg-[#ff9800] text-[#160042] disabled:opacity-60 disabled:cursor-not-allowed`}
        >
          {loading ? "Please wait..." : mode === "login" ? "Log in" : "Sign Up"}
        </button>
      </form>

      {/* Other providers: hidden entirely if none are configured */}
      {(HAS_GOOGLE || HAS_FACEBOOK || HAS_DISCORD) && (
        <>
          <div className={`dev-mono flex items-center gap-3 my-4 [@media(max-height:44rem)]:my-2.5 text-sm text-white/60`}>
            <span className="flex-1 h-px bg-white/15" />
            Or
            <span className="flex-1 h-px bg-white/15" />
          </div>
          {HAS_GOOGLE && (
            <GoogleSignInButton onToken={handleGoogleCredential} className={PILL} style={{ background: "#fff", color: "#160042", fontWeight: 700 }}>
              <Icon icon="logos:google-icon" width={22} height={22} />
              Continue with Google
            </GoogleSignInButton>
          )}
          {(HAS_FACEBOOK || HAS_DISCORD) && (
            <div className="flex gap-3 mt-3">
              {HAS_FACEBOOK && (
                <FacebookSignInButton onToken={handleFacebookToken} onError={setError} className={SMALL_PILL}>
                  <Icon icon="logos:facebook" width={18} height={18} />
                  Facebook
                </FacebookSignInButton>
              )}
              {HAS_DISCORD && (
                <DiscordSignInButton onToken={handleDiscordCode} className={SMALL_PILL}>
                  <Icon icon="logos:discord-icon" width={18} height={18} />
                  Discord
                </DiscordSignInButton>
              )}
            </div>
          )}
        </>
      )}

      <p className={`dev-mono text-center text-sm mt-6 [@media(max-height:44rem)]:mt-3`}>
        {mode === "login" ? "Don't have an account? " : "Already have an account? "}
        <button
          type="button"
          onClick={() => { setMode(mode === "login" ? "register" : "login"); setEmailDone(false); setError(""); }}
          className="cursor-pointer text-[#ff9800] hover:underline"
        >
          {mode === "login" ? "Sign up" : "Log in"}
        </button>
      </p>
    </div>
  );
}
