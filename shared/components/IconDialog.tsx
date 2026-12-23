"use client";

import { useLayoutEffect, useRef } from "react";
import { Icon } from "@iconify/react";
import AvatarPicker from "@mazaa/shared/components/AvatarPicker";
import FacetBackground from "@mazaa/shared/components/FacetBackground";

/** Pop-up to choose the profile icon. Escape, the X or a click outside closes it. */
export default function IconDialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label="Profile icon"
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="m-auto w-[calc(100%-2rem)] max-w-[34.5rem] max-h-[calc(100dvh-2rem)] overflow-hidden rounded-3xl p-0 text-white backdrop:bg-[rgba(11,0,33,0.45)]"
      style={{ background: "#160042", border: "1px solid rgba(255,255,255,0.25)", boxShadow: "0 24px 70px rgba(10,0,35,0.6), inset 0 1px 0 rgba(255,255,255,0.3)" }}
    >
      <div className="absolute inset-0" aria-hidden><FacetBackground night /></div>
      <div className="relative max-h-[calc(100dvh-2rem)] overflow-y-auto px-5 pt-12 pb-6 sm:p-8">
        <AvatarPicker onSaved={onClose} />
      </div>
      <button type="button" onClick={onClose} aria-label="Close"
        className="absolute top-3 right-3 sm:top-4 sm:right-4 w-10 h-10 rounded-full flex items-center justify-center cursor-pointer bg-white/10 hover:bg-white/20">
        <Icon icon="lucide:x" width={18} aria-hidden />
      </button>
    </dialog>
  );
}
