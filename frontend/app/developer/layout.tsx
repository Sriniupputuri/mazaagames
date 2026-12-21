"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { api } from "@/lib/api";
import { Btn, Spinner, inputCls, inputStyle } from "@/components/dev/ui";

export default function DeveloperLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, refreshUser, logout } = useAuth();
  const pathname = usePathname();

  const shell = (content: React.ReactNode) => (
    <div className="min-h-screen" style={{ background: "var(--p-bg)" }}>
      <header
        className="panel-dark panel-glass sticky top-0 z-30 flex items-center justify-between gap-3 px-4 sm:px-8 py-3"
        style={{ borderBottom: "1px solid var(--p-card-border)" }}
      >
        <Link href="/developer" className="flex flex-col">
          <span className="flex items-center gap-2 font-extrabold text-base tracking-tight">
            <span>🎮</span><span className="gradient-text">Mazaa Games</span>
          </span>
          <span className="text-[10px] font-extrabold uppercase tracking-widest" style={{ color: "#ff9800" }}>Developer portal</span>
        </Link>
        <nav className="flex items-center gap-2 text-sm font-bold">
          <Link href="/developers" className="px-3 py-2 rounded-lg hidden sm:block" style={{ color: "var(--p-text-3)" }}>Guidelines</Link>
          <Link href="/" className="px-3 py-2 rounded-lg" style={{ color: "var(--p-text-3)" }}>Portal</Link>
          {user && (
            <button onClick={logout} className="px-3 py-2 rounded-lg cursor-pointer" style={{ color: "var(--p-red)" }}>Sign out</button>
          )}
        </nav>
      </header>
      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-8">{content}</main>
    </div>
  );

  if (loading) return shell(<Spinner />);

  if (!user) {
    return shell(
      <div className="max-w-md mx-auto text-center space-y-4 py-16">
        <h1 className="text-2xl font-extrabold" style={{ color: "var(--p-text)" }}>Publish your game on Mazaa Games</h1>
        <p className="text-sm" style={{ color: "var(--p-text-3)" }}>
          Sign in or create a free account to open the developer portal.
        </p>
        <Link
          href={`/login?next=${encodeURIComponent(pathname)}`}
          className="inline-block px-6 py-3 rounded-xl text-sm font-bold text-white"
          style={{ background: "linear-gradient(135deg,#ff9800,#ff2975)" }}
        >
          Sign in
        </Link>
      </div>
    );
  }

  if (user.role === "user") return shell(<BecomeDeveloper onDone={refreshUser} />);

  return shell(children);
}

function BecomeDeveloper({ onDone }: { onDone: () => Promise<void> }) {
  const { user } = useAuth();
  const [studio, setStudio] = useState(user?.username ?? "");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      await api.becomeDeveloper(studio);
      await onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setBusy(false);
    }
  };

  return (
    <div className="panel-card max-w-lg mx-auto rounded-2xl p-6 sm:p-8 space-y-5" style={{ background: "var(--p-card)", border: "1px solid var(--p-card-border)", boxShadow: "var(--p-card-shadow)" }}>
      <div>
        <h1 className="text-2xl font-extrabold" style={{ color: "var(--p-text)" }}>Become a developer</h1>
        <p className="text-sm mt-1" style={{ color: "var(--p-text-3)" }}>
          Upload your HTML5 games, test them with our QA tool and send them for review. Approved games go live on Mazaa Games.
        </p>
      </div>
      <div>
        <p className="text-xs font-bold mb-1.5" style={{ color: "var(--p-text-3)" }}>Studio / publisher name</p>
        <input value={studio} onChange={(e) => setStudio(e.target.value)} maxLength={60} className={inputCls} style={inputStyle} />
        <p className="text-xs mt-1" style={{ color: "var(--p-faint)" }}>Shown as “Published by” on your games.</p>
      </div>
      <label className="flex items-start gap-2 text-sm cursor-pointer" style={{ color: "var(--p-text-2)" }}>
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="w-4 h-4 mt-0.5 accent-orange-500" />
        <span>
          I will only upload games I own or have the right to distribute, and I agree to the{" "}
          <Link href="/developers" className="underline" style={{ color: "#ff9800" }}>developer guidelines</Link>.
        </span>
      </label>
      {error && <p className="text-sm" style={{ color: "var(--p-red)" }}>{error}</p>}
      <Btn onClick={submit} disabled={!agree || !studio.trim() || busy} className="w-full">
        {busy ? "Setting up…" : "Open developer portal"}
      </Btn>
    </div>
  );
}
