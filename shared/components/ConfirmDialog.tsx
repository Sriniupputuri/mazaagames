"use client";

import { useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@iconify/react";
import FacetBackground from "./FacetBackground";

interface Props {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Asks before something is deleted. Opens on "Cancel"; Escape or a click outside also cancels. */
export default function ConfirmDialog(props: Props) {
  return props.isOpen ? createPortal(<Dialog {...props} />, document.body) : null;
}

function Dialog({ title, message, confirmLabel = "Delete", cancelLabel = "Cancel", loading = false, onConfirm, onCancel }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  // A modal <dialog> keeps the keyboard inside. Closing it before it is removed (hence the layout
  // effect) gives the keyboard back to the button that opened it.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const cancel = () => { if (!loading) onCancel(); };

  return (
    <dialog
      ref={ref}
      aria-labelledby="confirm-title"
      aria-describedby="confirm-message"
      onCancel={(e) => { e.preventDefault(); cancel(); }}
      onClick={(e) => { if (e.target === e.currentTarget) cancel(); }}
      className="panel-card m-auto w-[calc(100%-2rem)] max-w-sm overflow-hidden rounded-3xl p-0 backdrop:bg-[rgba(11,0,33,0.45)]"
      style={{ background: "#160042", border: "1px solid rgba(255,255,255,0.25)", boxShadow: "0 24px 70px rgba(10,0,35,0.6), inset 0 1px 0 rgba(255,255,255,0.3)" }}
    >
      {/* The app's own background: purple facets with soft orange and pink glows */}
      <div className="absolute inset-0" aria-hidden>
        <FacetBackground night />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_0%_0%,rgba(255,167,38,0.14),transparent_55%),radial-gradient(circle_at_100%_100%,rgba(255,41,117,0.14),transparent_55%)]" />
      </div>
      <div className="relative p-7 text-center">
        <span className="mx-auto w-14 h-14 rounded-full flex items-center justify-center" style={{ background: "rgba(255,82,82,0.16)", color: "var(--p-red)" }}>
          <Icon icon="lucide:trash-2" width={26} aria-hidden />
        </span>
        <h2 id="confirm-title" className="mt-4 text-xl font-extrabold break-words" style={{ color: "var(--p-text)" }}>{title}</h2>
        <p id="confirm-message" className="mt-2 text-sm leading-relaxed break-words" style={{ color: "var(--p-text-2)" }}>{message}</p>
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            autoFocus
            onClick={cancel}
            disabled={loading}
            className="flex-1 h-12 rounded-full text-sm font-bold cursor-pointer transition hover:brightness-125 disabled:cursor-not-allowed disabled:opacity-50"
            style={{ background: "rgba(255,255,255,0.16)", color: "#fff" }}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="flex-1 h-12 rounded-full text-sm font-bold text-white cursor-pointer transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-70"
            style={{ background: "#d92d4a" }}
          >
            {loading ? "Please wait…" : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
