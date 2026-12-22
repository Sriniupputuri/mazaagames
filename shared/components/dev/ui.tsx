"use client";

import { useState } from "react";
import { CheckItem, CheckStatus, SubmissionMessage, SubmissionStatus, SubmissionHistory } from "../../types";

// Shared building blocks for the developer portal and the admin moderation screens.

export const STATUS_META: Record<SubmissionStatus, { label: string; color: string; bg: string; hint: string }> = {
  draft:             { label: "Draft",             color: "var(--p-text-3)", bg: "rgba(148,163,184,0.15)", hint: "Not sent yet. Finish the steps and submit." },
  submitted:         { label: "Submitted",         color: "var(--p-blue)", bg: "rgba(96,165,250,0.15)",  hint: "Waiting in the moderation queue." },
  in_review:         { label: "In review",         color: "var(--p-purple)", bg: "rgba(192,132,252,0.15)", hint: "A moderator is testing your game." },
  changes_requested: { label: "Changes requested", color: "var(--p-amber)", bg: "rgba(251,191,36,0.15)",  hint: "Fix the issues in the messages, then submit again." },
  approved:          { label: "Live",              color: "var(--p-green)", bg: "rgba(74,222,128,0.15)",  hint: "Published on Mazaa Games." },
  rejected:          { label: "Rejected",          color: "var(--p-red)", bg: "rgba(248,113,113,0.15)", hint: "Not accepted. See the messages; you can edit and resubmit." },
};

export function StatusBadge({ status }: { status: SubmissionStatus }) {
  const m = STATUS_META[status];
  return (
    <span className="inline-block px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap" style={{ color: m.color, background: m.bg }}>
      {m.label}
    </span>
  );
}

const CHECK_META: Record<CheckStatus, { icon: string; color: string }> = {
  pass: { icon: "✓", color: "var(--p-green)" },
  warn: { icon: "!", color: "var(--p-amber)" },
  fail: { icon: "✕", color: "var(--p-red)" },
  info: { icon: "i", color: "var(--p-blue)" },
};

export function CheckSummaryBadge({ status, label }: { status?: "pass" | "warn" | "fail"; label: string }) {
  if (!status) return <span className="text-xs font-semibold" style={{ color: "var(--p-text-4)" }}>{label}: —</span>;
  const m = CHECK_META[status];
  return (
    <span className="text-xs font-bold whitespace-nowrap" style={{ color: m.color }}>
      {m.icon} {label}
    </span>
  );
}

export function CheckList({ items }: { items: CheckItem[] }) {
  const order: CheckStatus[] = ["fail", "warn", "pass", "info"];
  const sorted = [...items].sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status));
  return (
    <ul className="space-y-2">
      {sorted.map((c) => {
        const m = CHECK_META[c.status];
        return (
          <li key={c.id} className="flex items-start gap-3 rounded-xl px-3 py-2.5" style={{ background: "var(--p-subtle)" }}>
            <span
              className="w-5 h-5 shrink-0 rounded-full flex items-center justify-center text-[11px] font-extrabold mt-0.5"
              style={{ background: m.color, color: "#fff" }}
            >
              {m.icon}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold" style={{ color: "var(--p-text)" }}>{c.label}</p>
              <p className="text-xs leading-relaxed break-words" style={{ color: "var(--p-text-3)" }}>{c.message}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function Card({ title, right, children, className = "" }: { title?: React.ReactNode; right?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section
      className={`panel-card rounded-2xl p-5 ${className}`}
      style={{ background: "var(--p-card)", border: "1px solid var(--p-card-border)", boxShadow: "var(--p-card-shadow)" }}
    >
      {(title || right) && (
        <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
          {title && <h2 className="text-base font-extrabold" style={{ color: "var(--p-text)" }}>{title}</h2>}
          {right}
        </div>
      )}
      {children}
    </section>
  );
}

export const inputCls = "w-full px-4 py-2.5 rounded-xl text-sm outline-none";
export const inputStyle = {
  background: "var(--p-field)",
  border: "1px solid var(--p-input-border)",
  color: "var(--p-input-text)",
} as const;

export function Btn({
  children, onClick, disabled, variant = "primary", type = "button", className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: "primary" | "ghost" | "danger" | "success";
  type?: "button" | "submit";
  className?: string;
}) {
  const styles = {
    primary: { background: "linear-gradient(135deg,#ff9800,#ff2975)", color: "#fff" },
    success: { background: "linear-gradient(135deg,#22c55e,#16a34a)", color: "#fff" },
    danger:  { background: "rgba(248,113,113,0.15)", color: "var(--p-red)", border: "1px solid rgba(248,113,113,0.35)" },
    ghost:   { background: "var(--p-subtle)", color: "var(--p-text)", border: "1px solid var(--p-input-border)" },
  }[variant];
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-bold transition-opacity cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 hover:opacity-90 ${className}`}
      style={styles}
    >
      {children}
    </button>
  );
}

export function Chips({
  options, selected, onToggle, disabled,
}: { options: readonly string[]; selected: string[]; onToggle: (v: string) => void; disabled?: boolean }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const active = selected.includes(opt);
        return (
          <button
            key={opt}
            type="button"
            disabled={disabled}
            onClick={() => onToggle(opt)}
            className="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors disabled:cursor-not-allowed"
            style={
              active
                ? { background: "rgba(255,152,0,0.18)", color: "#ff9800", border: "1px solid rgba(255,152,0,0.4)" }
                : { background: "var(--p-subtle)", color: "var(--p-text-4)", border: "1px solid var(--p-input-border)" }
            }
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-bold mb-1.5" style={{ color: "var(--p-text-3)" }}>{label}</p>
      {children}
      {hint && <p className="text-xs mt-1" style={{ color: "var(--p-faint)" }}>{hint}</p>}
    </div>
  );
}

export function Spinner() {
  return (
    // The animated full-name logo as the loading indicator (public/brand in each app)
    <div className="flex justify-center py-16" role="status" aria-label="Loading">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/mazaa-games-full-logo.gif"
        alt=""
        width={1500}
        height={500}
        fetchPriority="high"
        className="w-56 sm:w-64 h-auto select-none pointer-events-none"
      />
    </div>
  );
}

export const formatBytes = (b: number) =>
  b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;

export const formatDate = (d?: string) =>
  d ? new Date(d).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "—";

export function MessageThread({
  messages, onSend, placeholder = "Write a message…",
}: { messages: SubmissionMessage[]; onSend?: (text: string) => Promise<void>; placeholder?: string }) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const send = async () => {
    if (!text.trim() || !onSend) return;
    setSending(true);
    setError("");
    try {
      await onSend(text.trim());
      setText("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to send");
    } finally {
      setSending(false);
    }
  };

  const roleColor = { developer: "#ff9800", admin: "var(--p-purple)", system: "var(--p-faint)" } as const;

  return (
    <div className="space-y-3">
      <div className="space-y-2 max-h-96 overflow-y-auto modal-scroll pr-1">
        {messages.length === 0 && (
          <p className="text-sm" style={{ color: "var(--p-text-4)" }}>No messages yet.</p>
        )}
        {messages.map((m) =>
          m.authorRole === "system" ? (
            <p key={m._id} className="text-xs text-center py-1" style={{ color: "var(--p-faint)" }}>
              {m.text} · {formatDate(m.createdAt)}
            </p>
          ) : (
            <div key={m._id} className="rounded-xl px-3 py-2.5" style={{ background: "var(--p-subtle)" }}>
              <p className="text-xs font-bold mb-1">
                <span style={{ color: roleColor[m.authorRole] }}>
                  {m.authorName} {m.authorRole === "admin" ? "(moderator)" : ""}
                </span>
                <span className="font-semibold ml-2" style={{ color: "var(--p-faint)" }}>{formatDate(m.createdAt)}</span>
              </p>
              <p className="text-sm whitespace-pre-wrap break-words" style={{ color: "var(--p-text-2)" }}>{m.text}</p>
            </div>
          )
        )}
      </div>
      {onSend && (
        <div className="space-y-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={placeholder}
            rows={3}
            className={`${inputCls} resize-none`}
            style={inputStyle}
          />
          {error && <p className="text-xs" style={{ color: "var(--p-red)" }}>{error}</p>}
          <div className="flex justify-end">
            <Btn onClick={send} disabled={sending || !text.trim()}>{sending ? "Sending…" : "Send"}</Btn>
          </div>
        </div>
      )}
    </div>
  );
}

export function Timeline({ history }: { history: SubmissionHistory[] }) {
  return (
    <ol className="space-y-2">
      {[...history].reverse().map((h, i) => (
        <li key={i} className="flex items-start gap-3 text-xs">
          <span className="w-2 h-2 rounded-full mt-1.5 shrink-0" style={{ background: STATUS_META[h.status].color }} />
          <div>
            <span className="font-bold" style={{ color: STATUS_META[h.status].color }}>{STATUS_META[h.status].label}</span>
            <span className="ml-2" style={{ color: "var(--p-faint)" }}>{formatDate(h.at)}</span>
            {h.note && <p style={{ color: "var(--p-text-3)" }}>{h.note}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
