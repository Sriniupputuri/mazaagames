"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@iconify/react";
import CoverWall from "@/components/CoverWall";
import { useAuth } from "@mazaa/shared/contexts/AuthContext";

const FIELD = "glass-field w-full h-13 pl-12 pr-12 rounded-2xl text-base text-white placeholder:text-white/60 bg-white/12 border border-white/25 outline-none transition-colors focus:border-[#ff9800] focus:bg-white/18";
const FIELD_ICON = "absolute left-4 top-1/2 -translate-y-1/2 text-white pointer-events-none";

export default function AdminLoginPage() {
  const { adminLogin } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await adminLogin(email, password);
      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative isolate min-h-dvh overflow-hidden flex items-center justify-center px-4 py-6 text-white">
      <CoverWall />

      <div className="relative w-full max-w-md rounded-[2rem] px-6 sm:px-10 py-8 sm:py-10 bg-[rgba(62,30,130,0.62)] backdrop-blur-2xl backdrop-saturate-150 border border-white/25 shadow-[0_30px_80px_rgba(10,0,35,0.55),inset_0_1px_0_rgba(255,255,255,0.35)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/mazaa-games-full-logo.gif" alt="Mazaa Games" width={1500} height={500} draggable={false} className="w-60 h-auto mx-auto select-none" />
        <h1 className="mt-4 text-center text-2xl font-extrabold tracking-tight">Admin sign in</h1>
        <p className="mt-1.5 text-center text-sm font-semibold text-white/75">Games, developers and earnings in one place</p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-3.5">
          <div className="relative">
            <Icon icon="lucide:mail" width={19} className={FIELD_ICON} aria-hidden />
            <input
              type="email"
              aria-label="Email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="username"
              className={FIELD}
            />
          </div>
          <div className="relative">
            <Icon icon="lucide:lock" width={19} className={FIELD_ICON} aria-hidden />
            <input
              type={showPassword ? "text" : "password"}
              aria-label="Password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              className={FIELD}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-full text-white cursor-pointer"
            >
              <Icon icon={showPassword ? "lucide:eye-off" : "lucide:eye"} width={19} aria-hidden />
            </button>
          </div>

          {error && <p role="alert" className="text-sm text-center font-bold text-[#ffb0b0]">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="group w-full h-13 !mt-6 rounded-full text-base font-extrabold inline-flex items-center justify-center gap-2 bg-[#ff9800] text-[#160042] cursor-pointer transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Signing in…" : "Sign in"}
            {!loading && <Icon icon="lucide:arrow-right" width={19} className="transition-transform group-hover:translate-x-1" aria-hidden />}
          </button>
        </form>
      </div>
    </main>
  );
}
