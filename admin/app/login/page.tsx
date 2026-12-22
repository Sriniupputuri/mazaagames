"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@mazaa/shared/contexts/AuthContext";

export default function AdminLoginPage() {
  const { adminLogin } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
    <div
      className="min-h-screen flex items-center justify-center px-4"
      style={{ background: "var(--p-bg)" }}
    >
      <div
        className="w-full max-w-sm rounded-2xl p-8"
        style={{ background: "var(--p-subtle)", border: "1px solid rgba(255,152,0,0.25)" }}
      >
        <div className="text-center mb-7">
          <div
            className="w-14 h-14 mx-auto rounded-full flex items-center justify-center"
            style={{ background: "linear-gradient(135deg,#ff9800,#ff2975)" }}
          >
            <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h1 className="text-xl font-extrabold mt-3" style={{ color: "var(--p-text)" }}>
            Admin Login
          </h1>
          <p className="text-sm font-semibold mt-1" style={{ color: "var(--p-text-3)" }}>
            Restricted access — admin accounts only
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="username"
            className="w-full px-4 py-3 rounded-xl text-sm outline-none"
            style={{ background: "var(--p-field)", border: "1px solid var(--p-input-border)", color: "var(--p-input-text)" }}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            className="w-full px-4 py-3 rounded-xl text-sm outline-none"
            style={{ background: "var(--p-field)", border: "1px solid var(--p-input-border)", color: "var(--p-input-text)" }}
          />

          {error && (
            <p className="text-sm text-center" style={{ color: "var(--p-red)" }}>
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl font-semibold text-sm text-white transition-all mt-2 cursor-pointer disabled:cursor-not-allowed"
            style={{
              background: loading ? "#3d1a8a" : "linear-gradient(135deg,#ff9800,#ff2975)",
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
