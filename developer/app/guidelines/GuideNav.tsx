"use client";

import { useEffect, useRef, useState } from "react";
import { NAV } from "./content";

/** Section menu: a column beside the text on wide screens, a scrolling bar above it on phones. */
export default function GuideNav() {
  const [current, setCurrent] = useState(NAV[0].id);
  const menu = useRef<HTMLElement>(null);

  useEffect(() => {
    const update = () => {
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const passed = NAV.filter((n) => (document.getElementById(n.id)?.getBoundingClientRect().top ?? Infinity) < 180);
      setCurrent(atEnd ? NAV[NAV.length - 1].id : (passed[passed.length - 1] ?? NAV[0]).id);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  // On phones, keep the current section visible in the menu
  useEffect(() => {
    const link = menu.current?.querySelector<HTMLElement>("[aria-current]");
    if (link) menu.current?.scrollTo({ left: link.offsetLeft - 24, behavior: "smooth" });
  }, [current]);

  return (
    <nav ref={menu} aria-label="Guidelines" className="swipe-menu relative dev-mono flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible lg:sticky lg:top-24 lg:self-start -mx-4 pl-4 pr-10 lg:mx-0 lg:px-0 pb-1 text-[13px]">
      {NAV.map((n) => {
        const on = n.id === current;
        return (
          <a
            key={n.id}
            href={`#${n.id}`}
            aria-current={on ? "location" : undefined}
            className="shrink-0 h-10 px-4 flex items-center rounded-full whitespace-nowrap transition-colors hover:bg-[var(--p-subtle)]"
            style={on ? { background: "var(--p-subtle-2)", color: "var(--p-text)", fontWeight: 700 } : { color: "var(--p-text-3)" }}
          >
            {n.label}
          </a>
        );
      })}
    </nav>
  );
}
