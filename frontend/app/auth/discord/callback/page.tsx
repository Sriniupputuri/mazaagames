"use client";

import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";

function DiscordCallbackContent() {
  const searchParams = useSearchParams();

  useEffect(() => {
    const code = searchParams.get("code");
    const error = searchParams.get("error");
    if (window.opener) {
      window.opener.postMessage({ source: "discord-oauth", code, error }, window.location.origin);
    }
    window.close();
  }, [searchParams]);

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div
        className="w-10 h-10 rounded-full border-4 animate-spin"
        style={{ borderColor: "rgba(0,0,0,0.08)", borderTopColor: "#ff9800" }}
      />
    </div>
  );
}

export default function DiscordCallbackPage() {
  return (
    <Suspense fallback={null}>
      <DiscordCallbackContent />
    </Suspense>
  );
}
