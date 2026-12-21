"use client";

import { usePathname } from "next/navigation";
import LogoCard from "./LogoCard";

// The home page (bubbles) shows the brand inside its counter bubble instead
const NO_LOGO_CARD_PAGES = ["/privacy", "/terms", "/about", "/blog", "/developers", "/careers", "/login", "/profile"];

export default function GlobalLogoCard() {
  const pathname = usePathname();

  // All-games page and game page handle the logo card themselves (phantom-measured)
  // Admin panel has its own chrome and shouldn't show the public site logo
  // Legal/about pages use an exit button instead
  if (
    pathname === "/" ||
    pathname === "/games" ||
    pathname.startsWith("/games/") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/developer/") || pathname === "/developer" ||
    pathname.startsWith("/auth/") ||
    NO_LOGO_CARD_PAGES.includes(pathname)
  )
    return null;

  return (
    <div
      style={{
        position: "fixed",
        top: 20,
        left: 16,
        width: 96,
        height: 96,
        borderRadius: 16,
        overflow: "hidden",
        zIndex: 50,
      }}
    >
      <LogoCard />
    </div>
  );
}
