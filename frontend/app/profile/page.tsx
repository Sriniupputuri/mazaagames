"use client";

import { useState, useEffect } from "react";
import { DEVELOPER_URL, ADMIN_URL } from "@mazaa/shared/lib/urls";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Icon } from "@iconify/react";
import AvatarPicker, { AvatarButton } from "@mazaa/shared/components/AvatarPicker";
import Footer from "@/components/Footer";
import GameGrid from "@/components/GameGrid";
import { useAuth } from "@mazaa/shared/contexts/AuthContext";
import { api } from "@mazaa/shared/lib/api";
import { Game, User } from "@mazaa/shared/types";

function StatPill({ icon, value, label }: { icon: string; value: number; label: string }) {
  return (
    <div
      className="flex-1 min-w-[110px] rounded-2xl px-4 py-4 flex flex-col items-center gap-1 text-center"
      style={{ background: "rgba(255,255,255,0.85)", border: "1px solid rgba(0,0,0,0.08)" }}
    >
      <Icon icon={icon} width={32} height={32} />
      <p className="text-2xl font-extrabold" style={{ color: "#160042" }}>{value}</p>
      <p className="text-[10px] font-extrabold tracking-widest uppercase" style={{ color: "rgba(22,0,66,0.5)" }}>
        {label}
      </p>
    </div>
  );
}

export default function ProfilePage() {
  const { user, loading: authLoading, logout } = useAuth();
  const router = useRouter();
  const [picking, setPicking] = useState(false);
  const [tab, setTab] = useState<"favorites" | "history">("favorites");
  const [profile, setProfile] = useState<User | null>(null);
  const [favorites, setFavorites] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) router.replace("/login");
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    api.getProfile()
      .then((p) => {
        setProfile(p);
        setFavorites((p.favorites as unknown as Game[]) ?? []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  const handleSignOut = () => {
    logout();
    router.push("/login");
  };

  const history = (profile?.playHistory ?? []).filter((h) => h.game && typeof h.game === "object") as Array<{
    game: Game;
    playedAt: string;
    count: number;
  }>;
  history.sort((a, b) => new Date(b.playedAt).getTime() - new Date(a.playedAt).getTime());
  const totalPlays = history.reduce((sum, h) => sum + h.count, 0);

  return (
    <div className="relative flex flex-col min-h-screen">

      {/* ── Top bar ── */}
      <header className="relative z-10 flex items-center justify-end px-4 md:px-10 lg:px-16 xl:px-20 py-5">
        {user && (
          <button
            onClick={handleSignOut}
            className="text-sm font-bold transition-opacity hover:opacity-70 cursor-pointer"
            style={{ color: "#fff" }}
          >
            Sign out
          </button>
        )}
      </header>

      <main className="relative z-10 flex-1 max-w-screen-xl mx-auto w-full px-4 md:px-10 lg:px-16 xl:px-20 pb-12">
        {authLoading || !user ? (
          <div className="flex items-center justify-center py-24">
            <div
              className="w-10 h-10 rounded-full border-4 animate-spin"
              style={{ borderColor: "rgba(0,0,0,0.08)", borderTopColor: "#ff9800" }}
            />
          </div>
        ) : (
          <div className="space-y-6">

            {/* Profile header */}
            <div
              className="rounded-2xl p-6 flex flex-wrap items-center gap-5"
              style={{ background: "rgba(255,255,255,0.85)", border: "1px solid rgba(0,0,0,0.08)" }}
            >
              <AvatarButton open={picking} onClick={() => setPicking((v) => !v)} className="w-20 h-20 text-3xl" />
              <div className="min-w-0">
                <h1 className="text-xl font-extrabold truncate" style={{ color: "#160042" }}>{user.username}</h1>
                <p className="text-sm font-semibold truncate" style={{ color: "rgba(22,0,66,0.55)" }}>{user.email}</p>
                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                  <span
                    className="inline-block text-[10px] font-extrabold tracking-widest uppercase px-2.5 py-1 rounded-full"
                    style={{
                      background: user.role === "admin" ? "rgba(251,191,36,0.2)" : "rgba(255,152,0,0.15)",
                      color: user.role === "admin" ? "#b45309" : "#e65100",
                    }}
                  >
                    {user.role === "admin" ? "⚙️ Admin" : user.role === "developer" ? "🛠️ Developer" : "🎮 Player"}
                  </span>
                  {profile?.createdAt && (
                    <span className="text-xs font-semibold" style={{ color: "rgba(22,0,66,0.45)" }}>
                      Member since {new Date(profile.createdAt).toLocaleDateString(undefined, { month: "short", year: "numeric" })}
                    </span>
                  )}
                </div>
              </div>
              {user.role === "developer" && (
                <Link href={DEVELOPER_URL}
                  className="ml-auto px-5 py-2.5 rounded-full text-sm font-bold text-white transition-all hover:-translate-y-0.5"
                  style={{ background: "linear-gradient(135deg,#ff9800,#ff2975)" }}
                >
                  Developer Portal →
                </Link>
              )}
              {user.role === "admin" && (
                <Link href={ADMIN_URL}
                  className="ml-auto px-5 py-2.5 rounded-full text-sm font-bold text-white transition-all hover:-translate-y-0.5"
                  style={{ background: "linear-gradient(135deg,#fbbf24,#f59e0b)" }}
                >
                  Admin Panel →
                </Link>
              )}
              {picking && <div className="w-full text-[#160042]"><AvatarPicker onSaved={() => setPicking(false)} /></div>}
            </div>

            {/* Stats */}
            <div className="flex flex-wrap gap-3">
              <StatPill icon="fluent-emoji:red-heart" value={favorites.length} label="Favorites" />
              <StatPill icon="fluent-emoji:joystick" value={history.length} label="Games Played" />
              <StatPill icon="fluent-emoji:fire" value={totalPlays} label="Total Plays" />
            </div>

            {/* Tabs */}
            <div className="flex gap-2">
              {(["favorites", "history"] as const).map((t) => (
                <button key={t} onClick={() => setTab(t)}
                  className="px-5 py-2 rounded-full text-sm font-bold capitalize transition-all cursor-pointer"
                  style={{
                    background: tab === t ? "linear-gradient(135deg,#ff9800,#ff2975)" : "rgba(255,255,255,0.85)",
                    color: tab === t ? "#fff" : "#160042",
                    border: tab === t ? "1px solid #ff9800" : "1px solid rgba(0,0,0,0.08)",
                  }}
                >
                  {t === "favorites" ? "❤️ Favorites" : "🕹️ Play History"}
                </button>
              ))}
            </div>

            {/* Tab content */}
            {tab === "favorites" && (
              <GameGrid games={favorites} loading={loading} />
            )}

            {tab === "history" && (
              <div>
                <p className="text-sm font-bold mb-4" style={{ color: "rgba(22,0,66,0.55)" }}>
                  {history.length} game{history.length !== 1 ? "s" : ""} played
                </p>
                {loading ? (
                  <div className="space-y-3">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <div key={i} className="h-16 rounded-xl animate-pulse" style={{ background: "rgba(255,255,255,0.5)" }} />
                    ))}
                  </div>
                ) : history.length === 0 ? (
                  <div className="text-center py-16">
                    <span className="text-5xl">🎮</span>
                    <p className="mt-3 text-sm font-semibold" style={{ color: "rgba(22,0,66,0.55)" }}>
                      You haven&apos;t played any games yet.
                    </p>
                    <Link href="/" className="inline-block mt-3 text-sm font-bold" style={{ color: "#e65100" }}>
                      Browse games →
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {history.map((entry, i) => (
                      <Link key={i} href={`/games/${entry.game.slug}`}
                        className="flex items-center gap-4 p-3 rounded-xl transition-all hover:-translate-y-0.5"
                        style={{ background: "rgba(255,255,255,0.85)", border: "1px solid rgba(0,0,0,0.08)" }}
                      >
                        <div className="relative w-16 h-9 rounded-lg overflow-hidden shrink-0">
                          <Image src={entry.game.thumbnail} alt={entry.game.title} fill className="object-cover" unoptimized />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold truncate" style={{ color: "#160042" }}>{entry.game.title}</p>
                          <p className="text-xs font-semibold" style={{ color: "rgba(22,0,66,0.45)" }}>
                            {new Date(entry.playedAt).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-bold" style={{ color: "#e65100" }}>{entry.count}x played</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
