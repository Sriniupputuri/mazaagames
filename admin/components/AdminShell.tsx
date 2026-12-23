"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Icon } from "@iconify/react";
import { useAuth } from "@mazaa/shared/contexts/AuthContext";
import { siteUrl } from "@mazaa/shared/lib/urls";
import Avatar from "@mazaa/shared/components/Avatar";
import IconDialog from "@mazaa/shared/components/IconDialog";
import { Spinner } from "@mazaa/shared/components/dev/ui";

/*
 * Frame of every admin page, built like the other two sites: the developer portal's glass top bar,
 * and the player site's icon sidebar (GenreNav), which opens on hover. On phones and tablets the
 * sidebar is a swipeable bar under the top bar.
 */

const NAV = [
  { href: "/", label: "Dashboard", icon: "fluent-emoji:house" },
  { href: "/submissions", label: "Submissions", icon: "fluent-emoji:clipboard" },
  { href: "/games", label: "Games", icon: "fluent-emoji:video-game" },
  { href: "/issues", label: "Issues", icon: "fluent-emoji:warning" },
  { href: "/categories", label: "Categories", icon: "fluent-emoji:card-index-dividers" },
  { href: "/earnings", label: "Earnings", icon: "fluent-emoji:money-bag" },
  { href: "/users", label: "Users", icon: "fluent-emoji:identification-card" },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const isLoginPage = pathname === "/login";
  const isAdmin = !!user && user.role === "admin";

  useEffect(() => {
    if (loading) return;
    if (!isAdmin && !isLoginPage) {
      router.replace("/login");
    } else if (isAdmin && isLoginPage) {
      router.replace("/");
    }
  }, [loading, isAdmin, isLoginPage, router]);

  if (isLoginPage) return <>{children}</>;

  if (loading || !isAdmin) return <div className="min-h-dvh flex items-center justify-center"><Spinner /></div>;

  return (
    <div className="min-h-dvh">
      <header
        className="sticky top-0 z-40 h-16 px-4 lg:px-6 flex items-center gap-3 backdrop-blur-xl"
        style={{ background: "rgba(42,18,89,0.72)", borderBottom: "1px solid var(--p-card-border)" }}
      >
        <Link href="/" aria-label="Mazaa Games admin" className="flex flex-col shrink-0 w-32">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/mazaa-games-full-logo.gif" alt="Mazaa Games" width={1500} height={500} draggable={false} className="w-full h-auto select-none" />
          <span className="self-end pr-2 -mt-1 text-xs leading-tight font-extrabold">Admin</span>
        </Link>
        <a
          href={siteUrl("/")}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden sm:inline-flex ml-auto items-center gap-1.5 px-4 py-2 rounded-full text-sm font-bold transition-colors hover:bg-white/10"
          style={{ color: "var(--p-text-2)" }}
        >
          Mazaa site <Icon icon="lucide:arrow-up-right" width={15} aria-hidden />
        </a>
        <div className="ml-auto sm:ml-0"><AccountMenu /></div>
      </header>

      <div className="lg:flex">
        <Sidebar pathname={pathname} />
        <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          <div className="max-w-[100rem] mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}

function Sidebar({ pathname }: { pathname: string }) {
  const navRef = useRef<HTMLElement>(null);

  // Phones: keep the open page's button in view inside the bar, also after the icons have loaded
  // and made the bar longer
  useEffect(() => {
    const nav = navRef.current;
    if (!nav?.firstElementChild) return;
    const centre = () => {
      const link = nav.querySelector('[aria-current="page"]')?.getBoundingClientRect();
      const n = nav.getBoundingClientRect();
      if (link) nav.scrollBy({ left: link.left + link.width / 2 - (n.left + n.width / 2) });
    };
    const observer = new ResizeObserver(centre);
    observer.observe(nav.firstElementChild);
    return () => observer.disconnect();
  }, [pathname]);

  return (
    // Keeps the closed sidebar's width in the page, so opening it slides over the content
    <div className="sticky top-16 z-30 shrink-0 w-full lg:w-[4.5rem] lg:h-[calc(100dvh-4rem)] lg:self-start lg:py-3 lg:pl-3">
      <nav
        ref={navRef}
        aria-label="Admin pages"
        className="group admin-nav w-full lg:h-full lg:w-[3.75rem] lg:hover:w-60 lg:has-[:focus-visible]:w-60 lg:hover:shadow-2xl bg-[rgba(42,18,89,0.85)] lg:bg-white/[0.07] lg:hover:bg-[rgba(58,28,120,0.85)] lg:has-[:focus-visible]:bg-[rgba(58,28,120,0.85)] backdrop-blur-xl lg:rounded-2xl lg:border lg:border-white/10 lg:transition-[width,background-color] lg:duration-200 motion-reduce:transition-none overflow-x-auto lg:overflow-x-hidden lg:overflow-y-auto overscroll-contain"
      >
        <ul className="flex lg:flex-col gap-2 lg:gap-1 w-max lg:w-full px-4 sm:px-6 lg:px-[0.3125rem] py-2 lg:py-3">
          {NAV.map((item) => {
            const on = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={on ? "page" : undefined}
                  aria-label={item.label}
                  className={`flex items-center gap-2 lg:gap-3 lg:w-full min-h-11 lg:min-h-12 px-4 lg:pl-2 lg:pr-2 lg:overflow-hidden rounded-full lg:rounded-xl whitespace-nowrap text-sm font-bold transition-colors focus-visible:-outline-offset-2 ${
                    on ? "text-white" : "text-white/75 hover:text-white bg-white/5 lg:bg-transparent hover:bg-white/10"
                  }`}
                  style={on ? { background: "rgba(255,152,0,0.25)", boxShadow: "inset 0 0 0 1px rgba(255,152,0,0.8)" } : undefined}
                >
                  <Icon icon={item.icon} className="shrink-0 w-6 h-6 lg:w-8 lg:h-8" aria-hidden />
                  <span className="lg:opacity-0 group-hover:opacity-100 group-has-[:focus-visible]:opacity-100 transition-opacity duration-200">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

function AccountMenu() {
  const { user, logout } = useAuth();
  const router = useRouter();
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
  const item = "w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold cursor-pointer hover:bg-white/10";

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Your account"
        className="flex items-center gap-3 h-11 pl-1 sm:pl-3 pr-1 rounded-full cursor-pointer transition-colors hover:bg-white/10"
      >
        <span className="hidden sm:block text-sm font-semibold max-w-40 truncate" style={{ color: "var(--p-text-2)" }}>{user.username}</span>
        <Avatar id={user.avatar} name={user.username} className="w-9 h-9 text-sm" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-60 rounded-2xl p-1.5 shadow-2xl" style={{ background: "var(--p-menu)", border: "1px solid var(--p-card-border)" }}>
          <div className="px-3 py-2.5">
            <p className="text-sm font-bold truncate">{user.username}</p>
            <p className="text-xs truncate" style={{ color: "var(--p-text-3)" }}>{user.email}</p>
          </div>
          <div className="h-px my-1" style={{ background: "var(--p-card-border)" }} />
          <a href={siteUrl("/")} target="_blank" rel="noopener noreferrer" role="menuitem" className={`${item} sm:hidden`} style={{ color: "var(--p-text-2)" }}>
            <Icon icon="lucide:arrow-up-right" width={16} aria-hidden /> Mazaa site
          </a>
          <button onClick={() => { setOpen(false); setPicking(true); }} role="menuitem" className={item} style={{ color: "var(--p-text-2)" }}>
            <Icon icon="lucide:smile" width={16} aria-hidden /> Change profile icon
          </button>
          <button onClick={() => { logout(); router.replace("/login"); }} role="menuitem" className={item} style={{ color: "var(--p-red)" }}>
            <Icon icon="lucide:log-out" width={16} aria-hidden /> Sign out
          </button>
        </div>
      )}
      {picking && <IconDialog onClose={() => setPicking(false)} />}
    </div>
  );
}
