"use client";

import Link from "next/link";

export default function ExitButton({ href = "/" }: { href?: string }) {
  return (
    <Link
      href={href}
      aria-label="Close"
      className="fixed top-5 right-5 md:top-6 md:right-8 z-20 w-11 h-11 rounded-full flex items-center justify-center transition-all hover:opacity-80 hover:-translate-y-0.5"
      style={{ background: "#160042", boxShadow: "0 4px 16px rgba(0,0,0,0.25)" }}
    >
      <svg
        width="18" height="18"
        viewBox="0 0 24 24" fill="none" stroke="white"
        strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"
      >
        <line x1="18" y1="6" x2="6" y2="18" />
        <line x1="6" y1="6" x2="18" y2="18" />
      </svg>
    </Link>
  );
}
