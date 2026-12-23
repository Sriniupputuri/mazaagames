"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { JetBrains_Mono } from "next/font/google";
import { Icon } from "@iconify/react";
import { useAuth } from "@mazaa/shared/contexts/AuthContext";
import { api } from "@mazaa/shared/lib/api";
import { Btn, Spinner, inputCls, inputStyle } from "@mazaa/shared/components/dev/ui";
import { siteUrl } from "@mazaa/shared/lib/urls";
import Landing from "@/components/landing/Landing";
import AnimatedBackground from "@mazaa/shared/components/AnimatedBackground";
import Avatar from "@mazaa/shared/components/Avatar";
import { forgetInvite, invite, rememberInvite } from "./invite";
import IconDialog from "@mazaa/shared/components/IconDialog";
import PortalLogo from "./PortalLogo";

const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--font-dev-mono" });

const NAV = [
  { href: "/", label: "My Games", match: (p: string) => p === "/" || p.startsWith("/submissions") },
  { href: "/earnings", label: "Earnings", match: (p: string) => p.startsWith("/earnings") },
  { href: "/refer", label: "Refer & Earn", match: (p: string) => p.startsWith("/refer") },
  { href: "/guidelines", label: "Guidelines", match: (p: string) => p.startsWith("/guidelines") },
];

export default function PortalShell({ children }: { children: React.ReactNode }) {
  const { user, loading, refreshUser } = useAuth();
  const pathname = usePathname();

  // Opened from another developer's invite link
  useEffect(rememberInvite, []);

  // The sign-in page and the OAuth popup callback have their own full-screen layout
  if (pathname === "/login" || pathname.startsWith("/auth/")) return <div className={mono.variable}><AnimatedBackground />{children}</div>;

  const shell = (content: React.ReactNode) => (
    <div className={`dev-studio min-h-screen has-[[data-wide]]:[--shell:100rem] ${mono.variable}`}>
      {/* The player site's own background */}
      <AnimatedBackground />
      <header
        className="sticky top-0 z-30 backdrop-blur-xl"
        style={{ background: "rgba(42,18,89,0.72)", borderBottom: "1px solid var(--p-card-border)" }}
      >
        <div className="max-w-[var(--shell,72rem)] mx-auto h-16 px-4 sm:px-8 flex items-center gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0" aria-label="Mazaa Games developer portal">
            <PortalLogo className="w-32" />
          </Link>

          <nav className="dev-mono hidden lg:flex items-center gap-1 mx-auto text-[13px]">
            {NAV.map((n) => {
              const active = n.match(pathname);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  className="px-3 lg:px-4 py-2 whitespace-nowrap rounded-full transition-colors"
                  style={
                    active
                      ? { background: "var(--p-text)", color: "#160042", fontWeight: 700 }
                      : { color: "var(--p-text-3)" }
                  }
                >
                  {n.label}
                </Link>
              );
            })}
            <Link href={siteUrl("/")} className="px-3 lg:px-4 py-2 whitespace-nowrap rounded-full inline-flex items-center gap-1.5" style={{ color: "var(--p-text-3)" }}>
              Mazaa site <Icon icon="lucide:arrow-up-right" width={14} />
            </Link>
          </nav>

          <div className="ml-auto lg:ml-0">
            {user ? <AccountMenu /> : !loading && (
              <Link href={`/login?next=${encodeURIComponent(pathname)}`} className="inline-flex items-center h-10 px-5 rounded-full text-sm font-bold"
                style={{ background: "var(--dev-accent)", color: "#1a0a00" }}>
                Sign in
              </Link>
            )}
          </div>
        </div>
      </header>
      <main className="max-w-[var(--shell,72rem)] mx-auto px-4 sm:px-8 py-8 sm:py-12">{content}</main>
    </div>
  );

  // The guidelines can be read without an account
  if (pathname.startsWith("/guidelines")) return shell(children);

  if (loading) return shell(<Spinner />);

  // Visitors without an account get the landing page, whichever page they opened.
  // After signing in they continue to that page.
  if (!user) return <Landing next={pathname} />;

  if (user.role === "user") return shell(<BecomeDeveloper onDone={refreshUser} />);

  return shell(children);
}

function AccountMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [picking, setPicking] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);

  if (!user) return null;
  const name = user.studioName || user.username;

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-3 h-11 pl-3 pr-1 rounded-full cursor-pointer transition-colors hover:bg-[var(--p-subtle)]"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span className="hidden sm:block text-sm font-semibold max-w-40 truncate" style={{ color: "var(--p-text-2)" }}>{name}</span>
        {user.avatar ? <Avatar id={user.avatar} name={name} className="w-9 h-9" /> : <span
          className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-extrabold uppercase"
          style={{ background: "rgba(255,152,0,0.16)", color: "var(--dev-accent)", border: "1px solid rgba(255,152,0,0.35)" }}
        >
          {name.charAt(0)}
        </span>}
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-56 rounded-2xl p-1.5 shadow-2xl"
          style={{ background: "var(--p-menu)", border: "1px solid var(--p-card-border)" }}
        >
          <div className="px-3 py-2.5">
            <p className="text-sm font-bold truncate">{name}</p>
            <p className="dev-mono text-[11px] truncate" style={{ color: "var(--p-faint)" }}>{user.email}</p>
          </div>
          <div className="h-px my-1" style={{ background: "var(--p-card-border)" }} />
          {[...NAV, { href: siteUrl("/"), label: "Mazaa site" }].map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setOpen(false)} role="menuitem"
              className="lg:hidden block px-3 py-2.5 rounded-xl text-sm hover:bg-[var(--p-subtle)]" style={{ color: "var(--p-text-2)" }}>
              {n.label}
            </Link>
          ))}
          <button onClick={() => { setOpen(false); setPicking(true); }} role="menuitem"
            className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm cursor-pointer hover:bg-[var(--p-subtle)]" style={{ color: "var(--p-text-2)" }}>
            <Icon icon="lucide:smile" width={16} /> Change profile icon
          </button>
          <button onClick={logout} role="menuitem"
            className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm cursor-pointer hover:bg-[var(--p-subtle)]" style={{ color: "var(--p-red)" }}>
            <Icon icon="lucide:log-out" width={16} /> Sign out
          </button>
        </div>
      )}
      {picking && <IconDialog onClose={() => setPicking(false)} />}
    </div>
  );
}

function BecomeDeveloper({ onDone }: { onDone: () => Promise<void> }) {
  const { user } = useAuth();
  const [studio, setStudio] = useState(user?.username ?? "");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [invitedBy, setInvitedBy] = useState("");

  useEffect(() => {
    const code = invite();
    if (code) api.invitedBy(code).then((r) => setInvitedBy(r.name)).catch(() => {});
  }, []);

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      await api.becomeDeveloper(studio, invite());
      forgetInvite();
      await onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setBusy(false);
    }
  };

  return (
    <div className="grid lg:grid-cols-2 gap-6 items-stretch">
      <div className="rounded-3xl p-8 sm:p-10 flex flex-col justify-end min-h-72"
        style={{ background: "radial-gradient(120% 90% at 20% 0%, rgba(255,152,0,0.22), transparent 60%), var(--p-card)", border: "1px solid var(--p-card-border)" }}>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
          You build the game.<br />We bring the players.
        </h1>
        <ul className="dev-mono mt-6 space-y-2 text-[13px]" style={{ color: "var(--p-text-3)" }}>
          {["Upload an HTML5 ZIP, checked automatically", "Test on desktop and phone sizes in the QA tool", "Talk to moderators right in the submission", "Go live under your own studio name"].map((t) => (
            <li key={t} className="flex items-start gap-2">
              <Icon icon="lucide:check" width={15} className="mt-0.5 shrink-0" style={{ color: "var(--dev-accent)" }} /> {t}
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-3xl p-8 sm:p-10 space-y-5" style={{ background: "var(--p-card)", border: "1px solid var(--p-card-border)" }}>
        <div>
          <h2 className="text-2xl font-extrabold">Become a developer</h2>
          <p className="text-sm mt-1" style={{ color: "var(--p-text-3)" }}>Takes a few seconds. You can change your studio name later.</p>
          {invitedBy && <p className="text-sm mt-2 font-semibold" style={{ color: "var(--dev-accent)" }}>Invited by {invitedBy}</p>}
        </div>
        <div>
          <label htmlFor="studio" className="block text-sm font-semibold mb-2">Studio / publisher name</label>
          <input id="studio" value={studio} onChange={(e) => setStudio(e.target.value)} maxLength={60}
            className={`${inputCls} h-12`} style={inputStyle} />
          <p className="dev-mono text-[11px] mt-1.5" style={{ color: "var(--p-faint)" }}>Shown as “Published by” on your games.</p>
        </div>
        <label className="flex items-start gap-3 text-sm cursor-pointer" style={{ color: "var(--p-text-2)" }}>
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="w-4 h-4 mt-0.5 accent-orange-500" />
          <span>
            I will only upload games I own or have the right to distribute, and I agree to the{" "}
            <Link href="/guidelines" target="_blank" rel="noopener noreferrer" className="underline" style={{ color: "var(--dev-accent)" }}>developer guidelines</Link>.
          </span>
        </label>
        {error && <p className="text-sm" style={{ color: "var(--p-red)" }}>{error}</p>}
        <Btn onClick={submit} disabled={!agree || !studio.trim() || busy} className="w-full h-12 !rounded-full">
          {busy ? "Setting up…" : "Open developer portal"}
        </Btn>
      </div>
    </div>
  );
}
