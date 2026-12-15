"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";

/*
 * Small action bubbles beside the logo bubble on the bubbles page:
 * Sign in (or Profile when logged in) on the left, Search on the right.
 * Search opens a pill above the logo bubble and filters games by title.
 */

interface Props {
  /** Radius of the logo bubble at the bottom of the screen. */
  counterR: number;
  /** Width of the frosted ring around the logo bubble. */
  halo: number;
  /** Width of the bubble field, to keep the action bubbles on screen. */
  fieldWidth: number;
  onSearch?: (q: string) => void;
}

const UserIcon = () => (
  <svg className="w-[38%] h-[38%]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
  </svg>
);
const SearchIcon = () => (
  <svg className="w-[38%] h-[38%]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);

export default function BubbleActions({ counterR, halo, fieldWidth, onSearch }: Props) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const size = Math.round(Math.min(92, Math.max(60, counterR * 0.42)));
  // Centre distance from the middle of the screen: just outside the logo bubble's
  // ring, but never so far that a bubble leaves a narrow (phone) screen.
  const offset = Math.min(counterR + halo + 18 + size / 2, (fieldWidth || 1280) / 2 - size / 2 - 8);
  const label = Math.max(10, Math.round(size * 0.15));

  const change = (v: string) => {
    setQ(v);
    onSearch?.(v);
  };
  const close = () => {
    change("");
    setOpen(false);
  };

  const place = (side: -1 | 1) => ({
    width: size,
    height: size,
    bottom: 18,
    left: `calc(50% + ${side * offset - size / 2}px)`,
  });

  return (
    <>
      {user ? (
        <Link href="/profile" className="bubble-action fixed" style={place(-1)} title={`Profile (${user.username})`} aria-label="Your profile">
          <UserIcon />
          <span style={{ fontSize: label }}>Profile</span>
        </Link>
      ) : (
        <Link href="/login" className="bubble-action fixed" style={place(-1)} title="Sign in" aria-label="Sign in">
          <UserIcon />
          <span style={{ fontSize: label }}>Sign in</span>
        </Link>
      )}

      <button
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        className={`bubble-action fixed cursor-pointer ${open || q ? "bubble-action-active" : ""}`}
        style={place(1)}
        title="Search games"
        aria-label="Search games"
        aria-expanded={open}
      >
        <SearchIcon />
        <span style={{ fontSize: label }}>Search</span>
      </button>

      {open && (
        <div
          className="bubble-search fixed left-1/2"
          style={{ bottom: counterR * 0.85 + halo + 16, width: Math.min(360, (fieldWidth || 1280) - 32), transform: "translateX(-50%)" }}
        >
          <SearchIcon />
          <input
            ref={inputRef}
            type="text"
            value={q}
            onChange={(e) => change(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && close()}
            placeholder="Search games…"
            aria-label="Search games"
          />
          <button type="button" onClick={close} aria-label="Close search" className="cursor-pointer">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}
    </>
  );
}
