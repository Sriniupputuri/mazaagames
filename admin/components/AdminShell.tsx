"use client";

import { useEffect, useRef, useState } from "react";
import { siteUrl } from "@mazaa/shared/lib/urls";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@mazaa/shared/contexts/AuthContext";

const NAV = [
  { href: "/", label: "Dashboard", icon: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" },
  { href: "/submissions", label: "Submissions", icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" },
  { href: "/games", label: "Games", icon: "M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" },
  { href: "/issues", label: "Issues", icon: "M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" },
  { href: "/categories", label: "Categories", icon: "M4 6h16M4 12h16M4 18h7" },
  { href: "/users", label: "Users", icon: "M17 20h5v-2a4 4 0 00-3-3.87M9 20H4v-2a4 4 0 013-3.87m6-4a4 4 0 10-8 0 4 4 0 008 0zm6 0a4 4 0 10-8 0 4 4 0 008 0z" },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const isLoginPage = pathname === "/login";
  const isAdmin = !!user && user.role === "admin";
  const [navOpen, setNavOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (loading) return;
    if (!isAdmin && !isLoginPage) {
      router.replace("/login");
    } else if (isAdmin && isLoginPage) {
      router.replace("/");
    }
  }, [loading, isAdmin, isLoginPage, router]);

  // Close the mobile drawer whenever the route changes
  useEffect(() => { setNavOpen(false); }, [pathname]);

  // <main> is its own scroll container on desktop, so start each page at the top
  useEffect(() => { mainRef.current?.scrollTo({ top: 0 }); }, [pathname]);

  if (isLoginPage) return <>{children}</>;

  if (loading || !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--p-bg)" }}>
        <div
          className="w-10 h-10 rounded-full border-4 animate-spin"
          style={{ borderColor: "var(--p-subtle-2)", borderTopColor: "#ff9800" }}
        />
      </div>
    );
  }

  const sidebarContent = (
    <>
      <div className="px-2 py-3 mb-2">
<p className="flex items-center gap-2 font-extrabold text-lg tracking-tight">
          <span>🎮</span><span className="gradient-text">Mazaa Games</span>
        </p>
        <p className="text-xs mt-0.5 font-extrabold uppercase tracking-widest" style={{ color: "#ff9800" }}>Admin</p>
      </div>

      <a
        href={siteUrl("/")}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-3 px-3 py-2.5 mb-2 rounded-xl text-sm font-bold transition-all hover:opacity-80"
        style={{ background: "rgba(255,152,0,0.12)", color: "#ff9800", border: "1px solid rgba(255,152,0,0.3)" }}
      >
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
        </svg>
        View Portal
      </a>

      {NAV.map((item) => {
        const active = item.href === "/" ? pathname === item.href : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-all"
            style={{
              background: active ? "linear-gradient(135deg,#ff9800,#ff2975)" : "transparent",
              color: active ? "#fff" : "var(--p-text-3)",
            }}
          >
            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={item.icon} />
            </svg>
            {item.label}
          </Link>
        );
      })}

      <div className="mt-auto pt-4" style={{ borderTop: "1px solid var(--p-card-border)" }}>
        <p className="px-3 text-xs font-semibold truncate" style={{ color: "var(--p-text-4)" }}>
          {user.username} ({user.email})
        </p>
        <button
          onClick={() => { logout(); router.replace("/login"); }}
          className="w-full mt-2 flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer hover:opacity-80"
          style={{ color: "var(--p-red)" }}
        >
          <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          Sign out
        </button>
      </div>
    </>
  );

  return (
    // On md+ the layout is locked to the viewport: the sidebar stays fixed and
    // only <main> scrolls. On mobile the page scrolls normally (sidebar is a drawer).
    <div className="min-h-screen md:h-screen md:flex md:overflow-hidden" style={{ background: "var(--p-bg)" }}>
      {/* Mobile top bar — hidden on md+ where the sidebar is always visible */}
      <div
        className="panel-dark panel-glass md:hidden flex items-center justify-between px-4 py-3 sticky top-0 z-30"
        style={{ borderBottom: "1px solid var(--p-card-border)" }}
      >
        <div>
<p className="flex items-center gap-2 font-extrabold text-base tracking-tight">
            <span>🎮</span><span className="gradient-text">Mazaa Games</span>
          </p>
          <p className="text-[10px] font-extrabold uppercase tracking-widest" style={{ color: "#ff9800" }}>Admin</p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={siteUrl("/")}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 rounded-lg cursor-pointer"
            style={{ background: "rgba(255,152,0,0.12)", color: "#ff9800" }}
            aria-label="View portal"
            title="View Portal"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </a>
          <button
            onClick={() => setNavOpen(true)}
            className="p-2 rounded-lg cursor-pointer"
            style={{ background: "var(--p-subtle)", color: "var(--p-text)" }}
            aria-label="Open menu"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile drawer backdrop */}
      {navOpen && (
        <div
          className="md:hidden fixed inset-0 z-40"
          style={{ background: "rgba(22,0,66,0.45)" }}
          onClick={() => setNavOpen(false)}
        />
      )}

      {/* Sidebar — slide-in drawer on mobile, static column on md+ */}
      <aside
        className="panel-dark panel-glass md:hidden fixed inset-y-0 left-0 z-50 w-64 flex flex-col p-4 gap-1 transition-transform duration-200 overflow-y-auto modal-scroll"
        style={{
          borderRight: "1px solid var(--p-card-border)",
          transform: navOpen ? "translateX(0)" : "translateX(-100%)",
        }}
      >
        {sidebarContent}
      </aside>
      <aside
        className="panel-dark panel-glass hidden md:flex md:w-56 md:shrink-0 md:h-full md:overflow-y-auto modal-scroll flex-col p-4 gap-1"
        style={{ borderRight: "1px solid var(--p-card-border)" }}
      >
        {sidebarContent}
      </aside>

      <main ref={mainRef} className="flex-1 min-w-0 md:h-full p-4 sm:p-6 md:p-8 md:overflow-y-auto modal-scroll">{children}</main>
    </div>
  );
}
