"use client";

import { useEffect, useRef } from "react";

interface GoogleTokenResponse {
  access_token: string;
  error?: string;
}

interface GoogleTokenClient {
  requestAccessToken: () => void;
}

interface GoogleOAuth2 {
  initTokenClient: (config: {
    client_id: string;
    scope: string;
    callback: (response: GoogleTokenResponse) => void;
  }) => GoogleTokenClient;
}

declare global {
  interface Window {
    google?: { accounts: { oauth2: GoogleOAuth2 } };
  }
}

const SCRIPT_SRC = "https://accounts.google.com/gsi/client";

interface Props {
  onToken: (accessToken: string) => void;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

/**
 * A fully custom, fully clickable button that opens Google's real OAuth
 * consent popup via the token client (google.accounts.oauth2) — unlike
 * google.accounts.id.prompt() (One Tap), this is meant to be click-triggered
 * and isn't subject to One Tap's dismissal cooldown.
 */
export default function GoogleSignInButton({ onToken, className, style, children }: Props) {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const tokenClientRef = useRef<GoogleTokenClient | null>(null);

  useEffect(() => {
    if (!clientId) return;

    const init = () => {
      if (!window.google) return;
      tokenClientRef.current = window.google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: "openid email profile",
        callback: (response) => {
          if (response.access_token) onToken(response.access_token);
        },
      });
    };

    if (window.google) {
      init();
      return;
    }

    const existing = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener("load", init);
      return () => existing.removeEventListener("load", init);
    }

    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = init;
    document.head.appendChild(script);
  }, [clientId, onToken]);

  if (!clientId) return null;

  return (
    <button
      type="button"
      onClick={() => tokenClientRef.current?.requestAccessToken()}
      className={className}
      style={{ font: "inherit", ...style }}
    >
      {children}
    </button>
  );
}
