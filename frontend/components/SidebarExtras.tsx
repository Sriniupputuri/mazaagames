"use client";

import { Icon } from "@iconify/react";

/*
 * Bottom of the genre sidebar, shown while it's open (desktops): social links and copyright.
 */

/** Fill in `href` to show an icon. */
const ALL_SOCIALS = [
  { label: "Discord", icon: "fa6-brands:discord", href: "" },
  { label: "Telegram", icon: "fa6-brands:telegram", href: "" },
  { label: "LinkedIn", icon: "fa6-brands:linkedin", href: "" },
  { label: "Facebook", icon: "fa6-brands:facebook", href: "" },
  { label: "X", icon: "fa6-brands:x-twitter", href: "" },
  { label: "Bluesky", icon: "fa6-brands:bluesky", href: "" },
  { label: "GitHub", icon: "fa6-brands:github", href: "" },
];
const SOCIALS = ALL_SOCIALS.filter((s) => s.href);

const SOCIAL = "h-11 flex items-center justify-center rounded-xl text-[#c4a7ff] hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2";

export default function SidebarExtras({ className = "" }: { className?: string }) {
  return (
    // Fixed width: the content doesn't re-wrap while the sidebar slides open
    <div className={`w-[16.5rem] px-3 pb-4 ${className}`}>
      {SOCIALS.length > 0 && (
        <ul aria-label="Follow us" className="grid grid-cols-4 gap-1 py-3 border-t border-white/15">
          {SOCIALS.map(({ label, icon, href }) => (
            <li key={label}>
              <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label} className={SOCIAL}>
                <Icon icon={icon} className="w-6 h-6" aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      )}

      <p className="text-sm font-semibold pt-3 border-t border-white/15 text-white/60">
        © Mazaa Games, {new Date().getFullYear()}
      </p>
    </div>
  );
}
