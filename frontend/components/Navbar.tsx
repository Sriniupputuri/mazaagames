"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import { useAuth } from "@mazaa/shared/contexts/AuthContext";
import AuthModal from "./AuthModal";
import { api } from "@mazaa/shared/lib/api";
import { Game } from "@mazaa/shared/types";

interface NavbarProps {
  onSearch?: (query: string) => void;
  searchQuery?: string;
}

export default function Navbar({ onSearch, searchQuery = "" }: NavbarProps) {
  const { user, logout, loading } = useAuth();
  const [query, setQuery] = useState(searchQuery);
  const [suggestions, setSuggestions] = useState<Game[]>([]);
  const [showSug, setShowSug] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const isHome = pathname === "/";
  const searchRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setQuery(searchQuery); }, [searchQuery]);

  useEffect(() => {
    const handler = () => setAuthOpen(true);
    document.addEventListener("auth:open", handler);
    return () => document.removeEventListener("auth:open", handler);
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setShowSug(false);
      if (userRef.current && !userRef.current.contains(e.target as Node)) setUserMenuOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleChange = async (val: string) => {
    setQuery(val);
    if (isHome && onSearch) onSearch(val);
    if (val.trim().length > 1) {
      try {
        const results = await api.getGames({ search: val });
        setSuggestions(results.slice(0, 5));
        setShowSug(results.length > 0);
      } catch {
        setSuggestions([]);
        setShowSug(false);
      }
    } else {
      setSuggestions([]); setShowSug(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSug(false);
    if (!isHome) router.push(`/?q=${encodeURIComponent(query)}`);
  };

  return (
    <>
      <nav className="nav-glass sticky top-0 z-50" style={{ borderBottom: "1px solid rgba(255,255,255,0.12)" }}>
        <div className="max-w-screen-2xl mx-auto px-4 h-16 flex items-center gap-4">

          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <span className="text-2xl">🎮</span>
            <span className="gradient-text font-extrabold text-xl tracking-tight hidden sm:block">
              Mazaa Games
            </span>
          </Link>

          {/* Search */}
          <div ref={searchRef} className="relative flex-1 max-w-xl mx-auto">
            <form onSubmit={handleSubmit}>
              <div className="relative">
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none text-white/50"
                  fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="text" value={query}
                  onChange={(e) => handleChange(e.target.value)}
                  onFocus={() => suggestions.length > 0 && setShowSug(true)}
                  onBlur={() => setTimeout(() => setShowSug(false), 150)}
                  placeholder="Search games..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-full text-sm outline-none"
                  style={{
                    background: "rgba(255,255,255,0.15)",
                    border: "2px solid rgba(255,255,255,0.3)",
                    color: "#fff",
                  }}
                />
              </div>
            </form>

            {showSug && (
              <div className="absolute top-full mt-2 w-full rounded-xl overflow-hidden shadow-2xl z-50"
                style={{ background: "rgba(11,0,33,0.95)", border: "1px solid rgba(255,152,0,0.3)", backdropFilter: "blur(16px)" }}>
                {suggestions.map((game) => (
                  <button key={game._id ?? game.slug}
                    onMouseDown={() => { setShowSug(false); router.push(`/games/${game.slug}`); }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:opacity-70 transition-opacity cursor-pointer"
                    style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                    <span className="text-sm font-medium text-white">{game.title}</span>
                    <span className="text-xs ml-auto px-2 py-0.5 rounded-full" style={{ background: "rgba(255,152,0,0.2)", color: "#ffa726" }}>
                      {game.category}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Desktop nav links */}
          <div className="hidden md:flex items-center gap-1 shrink-0">
            {["Action", "Puzzle", "Racing"].map((cat) => (
              <Link key={cat} href={`/?category=${cat}`}
                className="px-3 py-2 rounded-lg text-sm font-semibold text-white/80 hover:text-white transition-colors">
                {cat}
              </Link>
            ))}
          </div>

          {/* Auth */}
          <div ref={userRef} className="relative shrink-0">
            {loading ? null : !user ? (
              <button onClick={() => setAuthOpen(true)}
                className="btn-orange px-4 py-2 rounded-full text-sm font-bold cursor-pointer">
                Login
              </button>
            ) : (
              <>
                <button onClick={() => setUserMenuOpen((v) => !v)}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl transition-all cursor-pointer"
                  style={{ background: "rgba(255,255,255,0.15)", border: "1px solid rgba(255,255,255,0.25)" }}>
                  <div className="w-7 h-7 rounded-full flex items-center justify-center text-sm font-extrabold text-white"
                    style={{ background: "linear-gradient(135deg,#ff9800,#ff2975)" }}>
                    {user.username[0].toUpperCase()}
                  </div>
                  <span className="text-sm font-semibold text-white hidden sm:block">{user.username}</span>
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 top-full mt-2 w-44 rounded-xl py-1 shadow-2xl z-50"
                    style={{ background: "rgba(11,0,33,0.95)", border: "1px solid rgba(255,152,0,0.25)", backdropFilter: "blur(16px)" }}>
                    <Link href="/profile" onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2.5 text-sm text-white hover:opacity-70 transition-opacity">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      My Profile
                    </Link>
                    <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", margin: "4px 0" }} />
                    <button onClick={() => { logout(); setUserMenuOpen(false); }}
                      className="flex items-center gap-2 px-4 py-2.5 text-sm w-full text-left hover:opacity-70 transition-opacity cursor-pointer"
                      style={{ color: "#f87171" }}>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                      </svg>
                      Logout
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Mobile hamburger */}
          <button className="md:hidden p-2 rounded-lg text-white cursor-pointer" onClick={() => setMenuOpen((v) => !v)}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {menuOpen
                ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />}
            </svg>
          </button>
        </div>

        {menuOpen && (
          <div className="md:hidden px-4 pb-4 flex flex-col gap-1" style={{ borderTop: "1px solid rgba(255,255,255,0.1)" }}>
            {["Home","Action","Puzzle","Racing","Sports","Adventure"].map((item) => (
              <Link key={item} href={item === "Home" ? "/" : `/?category=${item}`}
                className="px-3 py-2.5 rounded-lg text-sm font-semibold text-white"
                onClick={() => setMenuOpen(false)}>
                {item}
              </Link>
            ))}
          </div>
        )}
      </nav>

      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} />
    </>
  );
}
