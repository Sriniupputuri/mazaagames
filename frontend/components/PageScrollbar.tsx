"use client";

import { useEffect } from "react";

/** How close to the window's right edge the cursor has to be, in px. */
const NEAR = 24;

/**
 * Keeps the page's scrollbar hidden until the cursor comes to the right edge of the window
 * (body.near-scrollbar in app/globals.css), like the genre sidebar's.
 */
export default function PageScrollbar() {
  useEffect(() => {
    const set = (near: boolean) => document.body.classList.toggle("near-scrollbar", near);
    const move = (e: MouseEvent) => set(window.innerWidth - e.clientX <= NEAR);
    const leave = () => set(false);
    window.addEventListener("mousemove", move, { passive: true });
    document.documentElement.addEventListener("mouseleave", leave);
    return () => {
      window.removeEventListener("mousemove", move);
      document.documentElement.removeEventListener("mouseleave", leave);
      leave();
    };
  }, []);

  return null;
}
