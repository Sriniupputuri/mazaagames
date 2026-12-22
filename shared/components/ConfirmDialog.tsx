"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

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

export default function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  loading = false,
  onConfirm,
  onCancel,
}: Props) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  if (!mounted || !isOpen) return null;

  const modal = (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.7)" }}
      onClick={(e) => e.target === e.currentTarget && onCancel()}
    >
      <div
        className="panel-card w-full max-w-sm rounded-2xl p-6"
        style={{ background: "var(--p-modal)", border: "1px solid rgba(255,152,0,0.3)" }}
      >
        <h2 className="text-lg font-extrabold mb-2" style={{ color: "var(--p-text)" }}>{title}</h2>
        <p className="text-sm mb-6" style={{ color: "var(--p-text-3)" }}>{message}</p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="flex-1 py-2.5 rounded-xl text-sm font-bold cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
            style={{ background: "var(--p-field)", color: "var(--p-text)" }}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white cursor-pointer disabled:cursor-not-allowed"
            style={{
              background: loading ? "#3d1a8a" : "linear-gradient(135deg,#ff9800,#ff2975)",
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? "Deleting..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}
