"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/*
 * Dropdown styled like the rest of the dark/orange theme. A native <select>
 * opens the operating system's white list, which CSS can't style, so this
 * renders its own menu. The menu is portaled to <body> with fixed positioning
 * so scrolling modals and cards can't clip it.
 */

export type SelectOption = string | { value: string; label: string };

interface Props {
  value: string;
  onChange: (value: string) => void;
  options: readonly SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  size?: "md" | "sm";
  className?: string;
  title?: string;
  ariaLabel?: string;
}

const norm = (o: SelectOption) => (typeof o === "string" ? { value: o, label: o } : o);

export default function ThemedSelect({
  value, onChange, options, placeholder = "Select…", disabled, size = "md", className = "", title, ariaLabel,
}: Props) {
  const opts = options.map(norm);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState<{ left: number; width: number; top?: number; bottom?: number; maxHeight: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const listId = useId();
  const selected = opts.find((o) => o.value === value);

  const place = () => {
    const r = triggerRef.current?.getBoundingClientRect();
    if (!r) return;
    const below = window.innerHeight - r.bottom - 8;
    const above = r.top - 8;
    const wanted = Math.min(280, opts.length * 40 + 12);
    const up = below < Math.min(wanted, 160) && above > below;
    setPos({
      left: r.left,
      width: Math.max(r.width, size === "sm" ? 140 : 180),
      ...(up ? { bottom: window.innerHeight - r.top + 4 } : { top: r.bottom + 4 }),
      maxHeight: Math.max(120, Math.min(280, up ? above : below)),
    });
  };

  const openMenu = () => {
    if (disabled) return;
    setActive(Math.max(0, opts.findIndex((o) => o.value === value)));
    place();
    setOpen(true);
  };

  const choose = (v: string) => {
    onChange(v);
    setOpen(false);
    triggerRef.current?.focus();
  };

  // Close on outside click, page scroll (outside the menu) or resize
  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => {
      const t = e.target as Node;
      if (!menuRef.current?.contains(t) && !triggerRef.current?.contains(t)) setOpen(false);
    };
    const close = () => setOpen(false);
    document.addEventListener("mousedown", outside);
    document.addEventListener("touchstart", outside);
    window.addEventListener("scroll", outside, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", outside);
      document.removeEventListener("touchstart", outside);
      window.removeEventListener("scroll", outside, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  // Keep the highlighted option scrolled into view
  useLayoutEffect(() => {
    if (open) menuRef.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (!open) {
      if (["Enter", " ", "ArrowDown", "ArrowUp"].includes(e.key)) { e.preventDefault(); openMenu(); }
      return;
    }
    if (e.key === "Escape" || e.key === "Tab") { setOpen(false); return; }
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(opts.length - 1, a + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === "Home") { e.preventDefault(); setActive(0); }
    else if (e.key === "End") { e.preventDefault(); setActive(opts.length - 1); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (opts[active]) choose(opts[active].value); }
    else if (e.key.length === 1) {
      // Type-ahead: jump to the next option starting with the typed letter
      const k = e.key.toLowerCase();
      const start = active + 1;
      const idx = [...opts.slice(start), ...opts.slice(0, start)].findIndex((o) => o.label.toLowerCase().startsWith(k));
      if (idx >= 0) setActive((start + idx) % opts.length);
    }
  };

  const sm = size === "sm";

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        title={title}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={onKeyDown}
        className={`flex items-center justify-between gap-2 text-left outline-none cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-orange-500/60 ${
          sm ? "px-3 py-1.5 rounded-lg text-xs font-bold" : "w-full px-4 py-2.5 rounded-xl text-sm"
        } ${className}`}
        style={{
          background: "var(--p-field)",
          border: `1px solid ${open ? "rgba(255,152,0,0.6)" : "var(--p-input-border)"}`,
          color: selected ? "var(--p-input-text)" : "var(--p-text-4)",
        }}
      >
        <span className="truncate">{selected ? selected.label : placeholder}</span>
        <svg
          className={`${sm ? "w-3 h-3" : "w-4 h-4"} shrink-0 transition-transform`}
          style={{ color: "#ff9800", transform: open ? "rotate(180deg)" : undefined }}
          fill="none" stroke="currentColor" viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && pos && createPortal(
        <ul
          ref={menuRef}
          id={listId}
          role="listbox"
          className="panel-card fixed z-[1000] p-1.5 rounded-xl overflow-y-auto modal-scroll"
          style={{
            left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom, maxHeight: pos.maxHeight,
            background: "var(--p-menu)",
            border: "1px solid rgba(255,152,0,0.35)",
            boxShadow: "0 12px 32px rgba(22,0,66,0.18)",
          }}
        >
          {opts.map((o, i) => {
            const isSel = o.value === value;
            const isActive = i === active;
            return (
              <li
                key={o.value}
                role="option"
                aria-selected={isSel}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(o.value)}
                className={`flex items-center justify-between gap-2 cursor-pointer rounded-lg ${sm ? "px-2.5 py-1.5 text-xs font-bold" : "px-3 py-2 text-sm font-semibold"}`}
                style={{
                  background: isSel ? "linear-gradient(135deg,#ff9800,#ff2975)" : isActive ? "rgba(255,152,0,0.15)" : "transparent",
                  color: isSel ? "#fff" : isActive ? "var(--p-orange)" : "var(--p-text-2)",
                }}
              >
                <span className="truncate">{o.label}</span>
                {isSel && (
                  <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </li>
            );
          })}
        </ul>,
        document.body
      )}
    </>
  );
}
