"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@mazaa/shared/contexts/AuthContext";

interface Props {
  onSearch?: (q: string) => void;
  searchQuery?: string;
}

export default function LogoCard({ onSearch, searchQuery = "" }: Props) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [q, setQ] = useState(searchQuery);
  const inputRef = useRef<HTMLInputElement>(null);
  const { user } = useAuth();

  useEffect(() => {
    if (searchOpen) inputRef.current?.focus();
  }, [searchOpen]);

  const handleChange = (val: string) => {
    setQ(val);
    onSearch?.(val);
  };

  const toggleSearch = () => {
    if (searchOpen) {
      handleChange("");
      setSearchOpen(false);
    } else {
      setSearchOpen(true);
    }
  };

  return (
    <div
      className="relative w-full h-full rounded-2xl overflow-hidden flex flex-col"
      style={{
        containerType: "inline-size",
        background: "linear-gradient(160deg, rgba(42,10,107,0.98) 0%, rgba(11,0,33,0.95) 50%, rgba(7,0,22,0.98) 100%)",
        border: "1px solid rgba(255,152,0,0.4)",
        backdropFilter: "blur(20px)",
        boxShadow: [
          "inset 0 1px 0 rgba(255,150,60,0.18)",
          "inset 0 -2px 0 rgba(0,0,0,0.5)",
          "inset 1px 0 0 rgba(255,120,40,0.08)",
          "inset -1px 0 0 rgba(0,0,0,0.3)",
          "2px 3px 0 rgba(200,70,0,0.4)",
          "4px 6px 0 rgba(22,0,66,0.25)",
          "6px 10px 0 rgba(42,10,107,0.12)",
          "8px 18px 28px rgba(0,0,0,0.55)",
        ].join(", "),
      }}
    >
      {/* Top light sheen */}
      <div
        className="absolute top-0 left-0 right-0 rounded-t-2xl pointer-events-none z-0"
        style={{
          height: "45%",
          background: "linear-gradient(180deg, rgba(255,140,60,0.10) 0%, rgba(255,100,30,0.04) 60%, transparent 100%)",
        }}
      />
      {/* Radial center glow */}
      <div
        className="absolute inset-0 pointer-events-none z-0"
        style={{
          background: "radial-gradient(ellipse at 50% 40%, rgba(255,152,0,0.08) 0%, transparent 70%)",
        }}
      />

      {/* Top 60% — brand name */}
      <Link
        href="/"
        className="relative z-10 flex flex-col items-center justify-center select-none hover:opacity-80 transition-opacity"
        style={{
          flex: 60,
          filter: "drop-shadow(1px 2px 0px rgba(22,0,66,1)) drop-shadow(0 0 6px rgba(255,152,0,0.35))",
        }}
      >
        <span
          className="gradient-text font-extrabold tracking-tight leading-none"
          style={{ fontSize: "clamp(10px, 23cqw, 22px)" }}
        >
          Mazaa
        </span>
        <span
          className="gradient-text font-extrabold tracking-tight leading-none"
          style={{ fontSize: "clamp(10px, 23cqw, 22px)" }}
        >
          Games
        </span>
      </Link>

      {/* Horizontal engraved divider */}
      <div
        className="relative z-10 mx-2"
        style={{
          height: "2px",
          background: "linear-gradient(90deg, transparent, rgba(255,152,0,0.28) 25%, rgba(255,152,0,0.28) 75%, transparent)",
          boxShadow: "0 1px 0 rgba(255,255,255,0.04), 0 -1px 0 rgba(0,0,0,0.4)",
        }}
      />

      {/* Bottom 40% — icons or search */}
      <div
        className="relative z-10 flex items-center justify-center"
        style={{ flex: 40 }}
      >
        {searchOpen ? (
          /* Full-width search input + X */
          <div className="w-full px-1.5">
            <div className="relative w-full">
              <input
                ref={inputRef}
                type="text"
                value={q}
                onChange={(e) => handleChange(e.target.value)}
                onKeyDown={(e) => e.key === "Escape" && toggleSearch()}
                placeholder="Search…"
                className="w-full rounded-md text-white placeholder-white/40 font-semibold outline-none"
                style={{
                  fontSize: "clamp(8px, 13cqw, 12px)",
                  padding: "3px 18px 3px 5px",
                  background: "rgba(0,0,0,0.4)",
                  border: "1px solid rgba(255,152,0,0.3)",
                  boxShadow: "inset 0 2px 4px rgba(0,0,0,0.5)",
                }}
              />
              <button
                onClick={toggleSearch}
                className="absolute right-1 top-1/2 -translate-y-1/2 text-white/40 hover:text-white transition-colors cursor-pointer"
              >
                <svg style={{ width: "clamp(8px, 13cqw, 12px)", height: "clamp(8px, 13cqw, 12px)" }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
        ) : (
          /* Profile + vertical divider + Search */
          <div className="flex items-center justify-center w-full h-full">
            {user ? (
              <Link
                href="/profile"
                className="flex-1 flex items-center justify-center h-full hover:bg-white/5 transition-colors"
                title={user.username}
                style={{ color: "rgba(255,255,255,0.5)", filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.8))" }}
              >
                <svg style={{ width: "clamp(10px, 19cqw, 18px)", height: "clamp(10px, 19cqw, 18px)" }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </Link>
            ) : (
              <Link
                href="/login"
                className="flex-1 flex items-center justify-center h-full hover:bg-white/5 transition-colors"
                title="Sign in"
                style={{ color: "rgba(255,255,255,0.5)", filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.8))" }}
              >
                <svg style={{ width: "clamp(10px, 19cqw, 18px)", height: "clamp(10px, 19cqw, 18px)" }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </Link>
            )}

            {/* Vertical engraved divider between icons */}
            <div
              className="self-stretch my-2"
              style={{
                width: "2px",
                background: "linear-gradient(180deg, transparent, rgba(255,152,0,0.28) 25%, rgba(255,152,0,0.28) 75%, transparent)",
                boxShadow: "1px 0 0 rgba(255,255,255,0.04), -1px 0 0 rgba(0,0,0,0.4)",
              }}
            />

            <button
              onClick={toggleSearch}
              className="flex-1 flex items-center justify-center h-full hover:bg-white/5 transition-colors cursor-pointer"
              title="Search"
              style={{ color: "rgba(255,255,255,0.5)", filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.8))" }}
            >
              <svg style={{ width: "clamp(10px, 19cqw, 18px)", height: "clamp(10px, 19cqw, 18px)" }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
