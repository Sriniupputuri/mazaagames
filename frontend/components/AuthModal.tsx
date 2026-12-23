"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@iconify/react";
import SignInCard from "./SignInCard";

/** Opens the sign-in pop-up from anywhere on the site. */
export const openSignIn = () => document.dispatchEvent(new CustomEvent("auth:open"));

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

/** The sign-in card over the dimmed page. Closes with ✕, Esc or a click outside. */
export default function AuthModal({ isOpen, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (isOpen) ref.current?.showModal();
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <dialog
      ref={ref}
      aria-label="Sign in"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto w-[min(100%,32rem)] max-h-dvh p-3 bg-transparent overflow-y-auto overscroll-contain [scrollbar-width:none] backdrop:bg-[rgba(20,4,56,0.55)] backdrop:backdrop-blur-sm"
    >
      <div className="relative">
        <SignInCard onDone={onClose} />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-3 right-3 w-11 h-11 flex items-center justify-center rounded-full text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-2"
        >
          <Icon icon="lucide:x" className="w-6 h-6" aria-hidden />
        </button>
      </div>
    </dialog>
  );
}

/** In the layout, so every page can open the pop-up with openSignIn(). */
export function AuthModalHost() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    document.addEventListener("auth:open", onOpen);
    return () => document.removeEventListener("auth:open", onOpen);
  }, []);

  return <AuthModal isOpen={open} onClose={() => setOpen(false)} />;
}
