"use client";

import { useEffect } from "react";

interface FacebookAuthResponse {
  accessToken: string;
}

interface FacebookLoginResponse {
  authResponse?: FacebookAuthResponse;
}

interface FacebookSDK {
  init: (params: { appId: string; cookie?: boolean; xfbml?: boolean; version: string }) => void;
  login: (callback: (response: FacebookLoginResponse) => void, options?: { scope?: string }) => void;
}

declare global {
  interface Window {
    FB?: FacebookSDK;
  }
}

const SCRIPT_SRC = "https://connect.facebook.net/en_US/sdk.js";

interface Props {
  onToken: (accessToken: string) => void;
  /** Called with a message to show when the Facebook window can't be opened. */
  onError: (message: string) => void;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

/** A fully custom, fully clickable button that opens Facebook's real login popup. */
export default function FacebookSignInButton({ onToken, onError, className, style, children }: Props) {
  const appId = process.env.NEXT_PUBLIC_FACEBOOK_APP_ID;

  useEffect(() => {
    if (!appId) return;

    const init = () => {
      window.FB?.init({ appId, cookie: true, xfbml: false, version: "v20.0" });
    };

    if (window.FB) {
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
    script.crossOrigin = "anonymous";
    script.onload = init;
    document.head.appendChild(script);
  }, [appId]);

  if (!appId) return null;

  const handleClick = () => {
    // Facebook refuses to sign in from http pages, which includes http://localhost
    if (window.location.protocol !== "https:") {
      onError("Facebook sign-in only works on the live https site. Please use another way to sign in here.");
      return;
    }
    if (!window.FB) {
      onError("Facebook sign-in couldn't load. Check your connection or ad blocker and try again.");
      return;
    }
    window.FB.login((response) => {
      if (response.authResponse?.accessToken) onToken(response.authResponse.accessToken);
    }, { scope: "email" });
  };

  return (
    <button type="button" onClick={handleClick} className={className} style={{ font: "inherit", ...style }}>
      {children}
    </button>
  );
}
