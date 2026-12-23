"use client";

import { useEffect, useState } from "react";
import { Icon } from "@iconify/react";

/*
 * Bottom of the genre sidebar, shown while it's open (desktops): social links, languages, copyright.
 * Anything that doesn't exist yet says "coming soon" when clicked.
 */

/** Fill in `href` to turn an icon into a link. */
const SOCIALS = [
  { label: "Discord", icon: "fa6-brands:discord", href: "" },
  { label: "Telegram", icon: "fa6-brands:telegram", href: "" },
  { label: "LinkedIn", icon: "fa6-brands:linkedin", href: "" },
  { label: "Facebook", icon: "fa6-brands:facebook", href: "" },
  { label: "X", icon: "fa6-brands:x-twitter", href: "" },
  { label: "Bluesky", icon: "fa6-brands:bluesky", href: "" },
  { label: "GitHub", icon: "fa6-brands:github", href: "" },
];

/** The site is only in English so far. */
const CURRENT = "en";
const LANGUAGES = [
  { code: "en", label: "English", flag: "us" },
  { code: "es", label: "Español", flag: "es" },
  { code: "de", label: "Deutsch", flag: "de" },
  { code: "fr", label: "Français", flag: "fr" },
  { code: "it", label: "Italiano", flag: "it" },
  { code: "pt", label: "Português", flag: "br" },
  { code: "tr", label: "Türkçe", flag: "tr" },
  { code: "pl", label: "Polski", flag: "pl" },
  { code: "id", label: "Indonesia", flag: "id" },
];

const SOCIAL = "h-11 flex items-center justify-center rounded-xl text-[#c4a7ff] hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2";

export default function SidebarExtras({ className = "" }: { className?: string }) {
  const [soon, setSoon] = useState("");

  useEffect(() => {
    if (!soon) return;
    const id = setTimeout(() => setSoon(""), 2000);
    return () => clearTimeout(id);
  }, [soon]);

  return (
    // Fixed width: the content doesn't re-wrap while the sidebar slides open
    <div className={`w-[16.5rem] px-3 pb-4 ${className}`}>
      <ul aria-label="Follow us" className="grid grid-cols-4 gap-1 py-3 border-t border-white/15">
        {SOCIALS.map(({ label, icon, href }) => (
          <li key={label}>
            {href ? (
              <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label} className={SOCIAL}>
                <Icon icon={icon} className="w-6 h-6" aria-hidden />
              </a>
            ) : (
              <button type="button" aria-label={label} title={label} onClick={() => setSoon(`${label} is coming soon`)} className={`${SOCIAL} w-full`}>
                <Icon icon={icon} className="w-6 h-6" aria-hidden />
              </button>
            )}
          </li>
        ))}
      </ul>

      <ul aria-label="Language" className="flex flex-wrap gap-2 py-4 border-t border-white/15">
        {LANGUAGES.map(({ code, label, flag }) => {
          const on = code === CURRENT;
          return (
            <li key={code}>
              <button
                type="button"
                lang={code}
                aria-pressed={on}
                onClick={() => !on && setSoon(`${label} is coming soon`)}
                className={`h-10 pl-1.5 pr-3.5 flex items-center gap-2 rounded-full text-sm font-bold transition-colors cursor-pointer focus-visible:outline-2 ${
                  on ? "bg-white text-[#160042]" : "border border-white/15 text-white hover:bg-white/15"
                }`}
              >
                <Icon icon={`circle-flags:${flag}`} className="w-7 h-7" aria-hidden />
                {label}
              </button>
            </li>
          );
        })}
      </ul>

      <p role="status" className={`text-sm font-semibold pt-3 border-t border-white/15 ${soon ? "text-[#ffc04d]" : "text-white/60"}`}>
        {soon || `© Mazaa Games, ${new Date().getFullYear()}`}
      </p>
    </div>
  );
}
