"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Icon } from "@iconify/react";
import { api } from "@mazaa/shared/lib/api";
import { Referrals } from "@mazaa/shared/types";
import { DEVELOPER_SHARE_PERCENT, formatMoney, formatMonth } from "@mazaa/shared/data/earnings";
import { Spinner } from "@mazaa/shared/components/dev/ui";

const CARD = { background: "var(--p-card)", border: "1px solid var(--p-card-border)" };

export default function ReferPage() {
  const [data, setData] = useState<Referrals | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api.myReferrals().then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) return <p style={{ color: "var(--p-red)" }}>Couldn&apos;t load your invite link: {error}</p>;
  if (!data) return <Spinner />;

  const link = `${window.location.origin}/?ref=${data.code}`;
  const text = "Publish your HTML5 games on Mazaa Games and earn from the ads:";

  const copy = async () => {
    field.current?.select();
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Not allowed here: the link is selected, so Ctrl+C works
    }
  };

  const steps = [
    { icon: "lucide:link", title: "Share your link", body: "Send it to other game developers." },
    { icon: "lucide:user-plus", title: "They join", body: "They open your link, sign up and become a developer." },
    { icon: "lucide:coins", title: "You earn", body: `When their games earn, you get ${data.percent}% on top of your own earnings.` },
  ];

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">Refer &amp; Earn</h1>
        <p className="mt-3 max-w-2xl leading-relaxed" style={{ color: "var(--p-text-2)" }}>
          Invite a developer and get {data.percent}% of the net ad revenue of their games for {data.months} months.
          They still get their full {DEVELOPER_SHARE_PERCENT}%: your bonus comes from our part.{" "}
          <Link href="/guidelines#earnings" className="underline" style={{ color: "var(--dev-accent)" }}>Read the rules</Link>
        </p>
      </div>

      <section aria-label="Your invite link" className="rounded-3xl p-6 sm:p-8" style={CARD}>
        <label htmlFor="invite" className="text-sm font-semibold" style={{ color: "var(--p-text-3)" }}>Your invite link</label>
        <div className="mt-2 flex flex-col sm:flex-row gap-3">
          <input ref={field} id="invite" readOnly value={link} onFocus={(e) => e.target.select()}
            className="dev-mono min-w-0 flex-1 h-12 px-5 rounded-full text-sm outline-none focus:border-[#ff9800]"
            style={{ background: "var(--p-field)", border: "1px solid var(--p-card-border)", color: "var(--p-text)" }} />
          <button type="button" onClick={copy} className="h-12 px-7 rounded-full text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer hover:brightness-110"
            style={{ background: "var(--dev-accent)", color: "#1a0a00" }}>
            <Icon icon={copied ? "lucide:check" : "lucide:copy"} width={17} />
            <span aria-live="polite">{copied ? "Copied" : "Copy link"}</span>
          </button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {[
            { icon: "lucide:message-circle", label: "WhatsApp", href: `https://wa.me/?text=${encodeURIComponent(`${text} ${link}`)}` },
            { icon: "lucide:send", label: "Telegram", href: `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}` },
            { icon: "lucide:mail", label: "Email", href: `mailto:?subject=${encodeURIComponent("Publish your games on Mazaa Games")}&body=${encodeURIComponent(`${text} ${link}`)}` },
          ].map((s) => (
            <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer"
              className="h-10 px-4 rounded-full text-sm font-semibold inline-flex items-center gap-2 transition-colors hover:bg-white/15"
              style={{ background: "var(--p-subtle)", border: "1px solid var(--p-card-border)" }}>
              <Icon icon={s.icon} width={16} /> {s.label}
            </a>
          ))}
        </div>
      </section>

      <ol className="grid sm:grid-cols-3 gap-3">
        {steps.map((s) => (
          <li key={s.title} className="rounded-2xl p-5" style={CARD}>
            <Icon icon={s.icon} width={24} style={{ color: "var(--dev-accent)" }} />
            <p className="mt-3 font-bold">{s.title}</p>
            <p className="mt-1 text-sm leading-relaxed" style={{ color: "var(--p-text-3)" }}>{s.body}</p>
          </li>
        ))}
      </ol>

      <div className="grid lg:grid-cols-2 gap-6 items-start">
        <section>
          <h2 className="text-2xl font-extrabold tracking-tight">Developers you invited</h2>
          <ul className="mt-4 rounded-2xl divide-y divide-white/[0.07]" style={CARD}>
            {data.invited.map((d) => (
              <li key={d._id} className="px-4 sm:px-5 py-3.5">
                <p className="font-semibold truncate">{d.name}</p>
                <p className="text-sm" style={{ color: "var(--p-text-3)" }}>
                  Joined {new Date(d.joinedAt).toLocaleDateString("en-US", { dateStyle: "medium" })} · bonus until the end of {formatMonth(d.until)}
                </p>
              </li>
            ))}
            {data.invited.length === 0 && <li className="px-4 sm:px-5 py-5 text-sm" style={{ color: "var(--p-text-3)" }}>Nobody has joined with your link yet.</li>}
          </ul>
        </section>
        <section>
          <div className="flex justify-between items-baseline gap-4">
            <h2 className="text-2xl font-extrabold tracking-tight">Your bonuses</h2>
            <p className="text-xl font-extrabold tabular-nums">{formatMoney(data.earnedCents)}</p>
          </div>
          <ul className="mt-4 rounded-2xl divide-y divide-white/[0.07]" style={CARD}>
            {data.earnings.map((m) => (
              <li key={m.month} className="flex justify-between gap-4 px-4 sm:px-5 py-3.5">
                <span>{formatMonth(m.month)}</span>
                <span className="font-bold tabular-nums">{formatMoney(m.amountCents)}</span>
              </li>
            ))}
            {data.earnings.length === 0 && (
              <li className="px-4 sm:px-5 py-5 text-sm" style={{ color: "var(--p-text-3)" }}>
                Bonuses appear here once a month and are added to your <Link href="/earnings" className="underline" style={{ color: "var(--dev-accent)" }}>balance</Link>.
              </li>
            )}
          </ul>
        </section>
      </div>
    </div>
  );
}
