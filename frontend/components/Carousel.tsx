"use client";

import type { ReactNode } from "react";
import { Icon } from "@iconify/react";
import { ROW_ROOM, useRowScroll } from "./useRowScroll";

const ARROW =
  "hidden lg:flex absolute top-1/2 -translate-y-1/2 z-10 w-11 h-11 items-center justify-center rounded-full bg-[rgba(74,42,140,0.8)] border border-white/20 text-white hover:bg-[rgba(98,64,168,0.95)] transition-colors cursor-pointer focus-visible:outline-2";

interface Props {
  /** What the row holds, for the arrows' names: "Previous …" and "More …" */
  label: string;
  /** Number of items in the row */
  count: number;
  /** The order means something (a ranking) */
  ordered?: boolean;
  className?: string;
  /** The <li> items */
  children: ReactNode;
}

/** One row that scrolls sideways: arrows at its sides (phones swipe), faded where there is more. */
export default function Carousel({ label, count, ordered = false, className = "", children }: Props) {
  const { rowRef, canLeft, canRight, update, scroll } = useRowScroll<HTMLElement>(count);
  const List = ordered ? "ol" : "ul";
  const mask = `linear-gradient(to right, ${canLeft ? "transparent" : "#000"}, #000 4rem, #000 calc(100% - var(--room) - 4rem), ${canRight ? "transparent calc(100% - var(--room))" : "#000"})`;

  return (
    <div className="relative">
      <List
        ref={rowRef as never}
        onScroll={update}
        className={`flex overflow-x-auto overflow-y-hidden [scrollbar-width:none] ${ROW_ROOM} ${className}`}
        style={{ maskImage: mask, WebkitMaskImage: mask }}
      >
        {children}
      </List>

      {canLeft && (
        <button type="button" aria-label={`Previous ${label}`} onClick={() => scroll(-1)} className={`${ARROW} left-0`}>
          <Icon icon="lucide:chevron-left" className="w-6 h-6" aria-hidden />
        </button>
      )}
      {canRight && (
        <button type="button" aria-label={`More ${label}`} onClick={() => scroll(1)} className={`${ARROW} right-0`}>
          <Icon icon="lucide:chevron-right" className="w-6 h-6" aria-hidden />
        </button>
      )}
    </div>
  );
}
