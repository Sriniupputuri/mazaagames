"use client";

import { useEffect, useState } from "react";
import { DEVELOPER_URL, ADMIN_URL } from "@mazaa/shared/lib/urls";
import Link from "next/link";
import Image from "next/image";
import { Icon } from "@iconify/react";
import AvatarPicker, { AvatarButton } from "@mazaa/shared/components/AvatarPicker";
import { useAuth } from "@mazaa/shared/contexts/AuthContext";
import { api } from "@mazaa/shared/lib/api";
import { Game, User } from "@mazaa/shared/types";

/** The profile, compact, for the pop-up over the logo bubble; signed out, a prompt to sign in. */
export default function ProfilePanel({ onClose }: { onClose: () => void }) {
  const { user, loading: authLoading, logout } = useAuth();
  const [picking, setPicking] = useState(false);
  const [tab, setTab] = useState<"favorites" | "history">("favorites");
  const [profile, setProfile] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    api
      .getProfile()
      .then(setProfile)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  if (authLoading) {
    return (
      <div className="flex justify-center py-10">
        <div className="w-8 h-8 rounded-full border-4 animate-spin" style={{ borderColor: "rgba(0,0,0,0.08)", borderTopColor: "#ff9800" }} />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="text-center py-4">
        <span className="text-4xl">🎮</span>
        <h2 className="mt-2 text-lg font-extrabold" style={{ color: "#160042" }}>Sign in to Mazaa Games</h2>
        <p className="mt-1 text-sm font-semibold" style={{ color: "rgba(22,0,66,0.55)" }}>
          Save favorites and pick up where you left off.
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <Link href="/login" className="dial-popup-btn is-primary">Sign in or create an account</Link>
        </div>
      </div>
    );
  }

  const favorites = ((profile?.favorites as unknown as Game[]) ?? []).filter((g) => g && typeof g === "object");
  const history = (profile?.playHistory ?? [])
    .filter((h) => h.game && typeof h.game === "object")
    .map((h) => h as { game: Game; playedAt: string; count: number })
    .sort((a, b) => new Date(b.playedAt).getTime() - new Date(a.playedAt).getTime());
  const totalPlays = history.reduce((s, h) => s + h.count, 0);

  const signOut = () => {
    logout();
    onClose();
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3 pr-8">
        <AvatarButton open={picking} onClick={() => setPicking((v) => !v)} className="w-14 h-14 text-2xl" />
        <div className="min-w-0">
          <h2 className="text-lg font-extrabold truncate" style={{ color: "#160042" }}>{user.username}</h2>
          <p className="text-xs font-semibold truncate" style={{ color: "rgba(22,0,66,0.55)" }}>{user.email}</p>
          <span
            className="inline-block mt-1 text-[10px] font-extrabold tracking-widest uppercase px-2 py-0.5 rounded-full"
            style={{
              background: user.role === "admin" ? "rgba(251,191,36,0.2)" : "rgba(255,152,0,0.15)",
              color: user.role === "admin" ? "#b45309" : "#e65100",
            }}
          >
            {user.role === "admin" ? "⚙️ Admin" : user.role === "developer" ? "🛠️ Developer" : "🎮 Player"}
          </span>
        </div>
      </div>

      {picking && <div className="w-full text-[#160042]"><AvatarPicker onSaved={() => setPicking(false)} /></div>}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { icon: "fluent-emoji:red-heart", value: favorites.length, label: "Favorites" },
          { icon: "fluent-emoji:joystick", value: history.length, label: "Played" },
          { icon: "fluent-emoji:fire", value: totalPlays, label: "Plays" },
        ].map((s) => (
          <div key={s.label} className="dial-popup-card flex flex-col items-center py-2">
            <Icon icon={s.icon} width={22} height={22} />
            <p className="text-lg font-extrabold leading-tight" style={{ color: "#160042" }}>{loading ? "–" : s.value}</p>
            <p className="text-[9px] font-extrabold tracking-widest uppercase" style={{ color: "rgba(22,0,66,0.5)" }}>{s.label}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        {(["favorites", "history"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`dial-popup-btn flex-1 ${tab === t ? "is-primary" : ""}`}
            aria-pressed={tab === t}
          >
            {t === "favorites" ? "❤️ Favorites" : "🕹️ History"}
          </button>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-12 rounded-xl animate-pulse" style={{ background: "rgba(0,0,0,0.05)" }} />
          ))}
        </div>
      ) : (
        (() => {
          const rows =
            tab === "favorites"
              ? favorites.map((g) => ({ game: g, note: "" }))
              : history.map((h) => ({ game: h.game, note: `${h.count}× · ${new Date(h.playedAt).toLocaleDateString()}` }));
          if (!rows.length)
            return (
              <p className="text-center text-sm font-semibold py-6" style={{ color: "rgba(22,0,66,0.55)" }}>
                {tab === "favorites" ? "No favorites yet." : "You haven't played any games yet."}
              </p>
            );
          return (
            <div className="space-y-1.5">
              {rows.map(({ game, note }) => (
                <Link key={game._id ?? game.slug} href={`/games/${game.slug}`} className="dial-popup-card flex items-center gap-3 p-2 transition-transform hover:-translate-y-0.5">
                  <div className="relative w-14 h-8 rounded-md overflow-hidden shrink-0">
                    <Image src={game.thumbnail} alt="" fill className="object-cover" unoptimized />
                  </div>
                  <p className="flex-1 min-w-0 text-sm font-bold truncate" style={{ color: "#160042" }}>{game.title}</p>
                  {note && <p className="text-[11px] font-bold shrink-0" style={{ color: "#e65100" }}>{note}</p>}
                </Link>
              ))}
            </div>
          );
        })()
      )}

      {/* Footer actions */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        {user.role === "developer" && <Link href={DEVELOPER_URL} className="dial-popup-btn is-primary">Developer Portal</Link>}
        {user.role === "admin" && <Link href={ADMIN_URL} className="dial-popup-btn is-primary">Admin Panel</Link>}
        <Link href="/profile" className="dial-popup-btn">Full profile</Link>
        <button type="button" onClick={signOut} className="dial-popup-btn ml-auto cursor-pointer">Sign out</button>
      </div>
    </div>
  );
}
