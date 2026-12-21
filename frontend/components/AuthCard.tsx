"use client";

import { useState } from "react";
import { Icon } from "@iconify/react";
import { useAuth } from "@/contexts/AuthContext";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import FacebookSignInButton from "@/components/FacebookSignInButton";
import DiscordSignInButton from "@/components/DiscordSignInButton";

const socialButtonStyle = {
  background: "rgba(0,0,0,0.03)",
  border: "1px solid rgba(0,0,0,0.08)",
} as const;

const inputStyle = {
  background: "rgba(0,0,0,0.04)",
  border: "1px solid rgba(0,0,0,0.12)",
  color: "#160042",
} as const;

export default function AuthCard() {
  const { login, register, googleLogin, facebookLogin, discordLogin } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [form, setForm] = useState({ username: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (key: string, val: string) => setForm((f) => ({ ...f, [key]: val }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (mode === "register" && form.password !== form.confirm) {
      setError("Passwords do not match");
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
    <div
      className="w-full max-w-md mx-auto rounded-2xl p-8"
      style={{ background: "rgba(255,255,255,0.97)", boxShadow: "0 4px 24px rgba(0,0,0,0.08)" }}
    >
      <div className="flex flex-col items-center text-center gap-2 mb-6">
        <div
          className="w-14 h-14 rounded-full flex items-center justify-center"
          style={{ background: "linear-gradient(135deg,#ff9800,#ff2975)" }}
        >
          <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
        </div>
        <h1 className="text-xl font-extrabold" style={{ color: "#160042" }}>
          {mode === "login" ? "Welcome back" : "Join Mazaa Games"}
        </h1>
        <p className="text-sm font-semibold" style={{ color: "rgba(22,0,66,0.55)" }}>
          Sign in to track favorites, play history and more.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex rounded-xl p-1 mb-5" style={{ background: "rgba(0,0,0,0.05)" }}>
        {(["login", "register"] as const).map((m) => (
          <button
            key={m}
            onClick={() => { setMode(m); setError(""); }}
            className="flex-1 py-2 rounded-lg text-sm font-bold capitalize transition-all cursor-pointer"
            style={{
              background: mode === m ? "linear-gradient(135deg,#ff9800,#ff2975)" : "transparent",
              color: mode === m ? "#fff" : "rgba(22,0,66,0.55)",
            }}
          >
            {m === "login" ? "Login" : "Sign Up"}
          </button>
        ))}
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-3">
        {mode === "register" && (
          <input
            type="text"
            placeholder="Username"
            value={form.username}
            onChange={(e) => set("username", e.target.value)}
            required
            className="w-full px-4 py-3 rounded-xl text-sm outline-none"
            style={inputStyle}
          />
        )}
        <input
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={(e) => set("email", e.target.value)}
          required
          className="w-full px-4 py-3 rounded-xl text-sm outline-none"
          style={inputStyle}
        />
        <input
          type="password"
          placeholder="Password"
          value={form.password}
          onChange={(e) => set("password", e.target.value)}
          required
          className="w-full px-4 py-3 rounded-xl text-sm outline-none"
          style={inputStyle}
        />
        {mode === "register" && (
          <input
            type="password"
            placeholder="Confirm password"
            value={form.confirm}
            onChange={(e) => set("confirm", e.target.value)}
            required
            className="w-full px-4 py-3 rounded-xl text-sm outline-none"
            style={inputStyle}
          />
        )}

        {error && (
          <p className="text-sm text-center font-semibold" style={{ color: "#dc2626" }}>
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-xl font-bold text-sm text-white transition-all mt-2 cursor-pointer disabled:cursor-not-allowed"
          style={{
            background: loading ? "#f0a878" : "linear-gradient(135deg,#ff9800,#ff2975)",
            opacity: loading ? 0.8 : 1,
          }}
        >
          {loading ? "Please wait..." : mode === "login" ? "Login" : "Create Account"}
        </button>
      </form>

      {/* Other providers — hidden entirely if none are configured */}
      {(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
        process.env.NEXT_PUBLIC_FACEBOOK_APP_ID ||
        process.env.NEXT_PUBLIC_DISCORD_CLIENT_ID) && (
        <div
          className="grid gap-2.5 mt-5"
          style={{
            gridTemplateColumns: `repeat(${
              (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ? 1 : 0) +
              (process.env.NEXT_PUBLIC_FACEBOOK_APP_ID ? 1 : 0) +
              (process.env.NEXT_PUBLIC_DISCORD_CLIENT_ID ? 1 : 0)
            }, 1fr)`,
          }}
        >
          {process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID && (
            <GoogleSignInButton
              onToken={handleGoogleCredential}
              className="flex flex-col items-center gap-1.5 py-3 rounded-xl cursor-pointer w-full"
              style={socialButtonStyle}
            >
              <Icon icon="logos:google-icon" width={20} height={20} />
              <span className="text-[10px] font-bold" style={{ color: "rgba(22,0,66,0.55)" }}>Google</span>
            </GoogleSignInButton>
          )}
          {process.env.NEXT_PUBLIC_FACEBOOK_APP_ID && (
            <FacebookSignInButton
              onToken={handleFacebookToken}
              className="flex flex-col items-center gap-1.5 py-3 rounded-xl cursor-pointer w-full"
              style={socialButtonStyle}
            >
              <Icon icon="logos:facebook" width={20} height={20} />
              <span className="text-[10px] font-bold" style={{ color: "rgba(22,0,66,0.55)" }}>Facebook</span>
            </FacebookSignInButton>
          )}
          {process.env.NEXT_PUBLIC_DISCORD_CLIENT_ID && (
            <DiscordSignInButton
              onToken={handleDiscordCode}
              className="flex flex-col items-center gap-1.5 py-3 rounded-xl cursor-pointer w-full"
              style={socialButtonStyle}
            >
              <Icon icon="logos:discord-icon" width={20} height={20} />
              <span className="text-[10px] font-bold" style={{ color: "rgba(22,0,66,0.55)" }}>Discord</span>
            </DiscordSignInButton>
          )}
        </div>
      )}

      <p className="text-center text-sm mt-5" style={{ color: "rgba(22,0,66,0.55)" }}>
        {mode === "login" ? "Don't have an account? " : "Already have an account? "}
        <button
          onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}
          className="font-bold cursor-pointer"
          style={{ color: "#e65100" }}
        >
          {mode === "login" ? "Sign up" : "Login"}
        </button>
      </p>
    </div>
  );
}
