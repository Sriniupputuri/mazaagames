"use client";

import { useEffect, useRef } from "react";

const AD_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

interface AdSlotProps {
  /** AdSense ad slot ID from your AdSense dashboard */
  slot: string;
  width?: number | string;
  height?: number | string;
  /** AdSense format, e.g. "auto" (responsive). "" for a fixed-size unit of width × height. */
  format?: string;
  className?: string;
  /** Size label shown on the placeholder box, e.g. "728 × 90" */
  placeholderLabel?: string;
}

export default function AdSlot({
  slot,
  width = "100%",
  height,
  format = "auto",
  className = "",
  placeholderLabel,
}: AdSlotProps) {
  const pushed = useRef(false);

  useEffect(() => {
    if (!AD_CLIENT || pushed.current) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      pushed.current = true;
    } catch {
      // AdSense script not ready yet — safe to ignore
    }
  }, []);

  // Colored container is always visible — it stays as the backdrop until a
  // real ad fills the slot (AdSense renders its iframe on top when filled).
  return (
    <div
      className={`rounded-xl overflow-hidden flex items-center justify-center select-none ${className}`}
      style={{
        width,
        height,
        background: "linear-gradient(145deg,#c8ecec 0%,#addede 100%)",
      }}
    >
      {AD_CLIENT ? (
        <ins
          className="adsbygoogle"
          // format "" = a fixed-size unit: AdSense reads its size from this element
          style={format ? { display: "block", width: "100%", height: "100%" } : { display: "inline-block", width, height }}
          data-ad-client={AD_CLIENT}
          data-ad-slot={slot}
          {...(format ? { "data-ad-format": format, "data-full-width-responsive": "true" } : {})}
        />
      ) : (
        <div className="text-center">
          <p className="font-bold text-2xl" style={{ color: "rgba(0,100,100,0.18)" }}>
            AD
          </p>
          {placeholderLabel && (
            <p className="text-xs font-semibold" style={{ color: "rgba(0,100,100,0.14)" }}>
              {placeholderLabel}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
