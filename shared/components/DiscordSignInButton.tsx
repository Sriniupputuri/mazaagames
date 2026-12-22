"use client";

interface Props {
  onToken: (code: string, redirectUri: string) => void;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

/**
 * Discord has no client-side SDK like Google/Facebook — this opens Discord's
 * OAuth2 authorize page in a popup, and app/auth/discord/callback relays the
 * resulting authorization code back here via postMessage.
 */
export default function DiscordSignInButton({ onToken, className, style, children }: Props) {
  const clientId = process.env.NEXT_PUBLIC_DISCORD_CLIENT_ID;

  if (!clientId) return null;

  const handleClick = () => {
    const redirectUri = `${window.location.origin}/auth/discord/callback`;
    const authorizeUrl = new URL("https://discord.com/api/oauth2/authorize");
    authorizeUrl.searchParams.set("client_id", clientId);
    authorizeUrl.searchParams.set("redirect_uri", redirectUri);
    authorizeUrl.searchParams.set("response_type", "code");
    authorizeUrl.searchParams.set("scope", "identify email");

    const popup = window.open(authorizeUrl.toString(), "discord-oauth", "width=500,height=750");

    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.source !== "discord-oauth") return;
      window.removeEventListener("message", handleMessage);
      if (event.data.code) onToken(event.data.code, redirectUri);
    };
    window.addEventListener("message", handleMessage);

    // Stop listening if the user closes the popup without completing sign-in
    const pollClosed = setInterval(() => {
      if (popup?.closed) {
        clearInterval(pollClosed);
        window.removeEventListener("message", handleMessage);
      }
    }, 500);
  };

  return (
    <button type="button" onClick={handleClick} className={className} style={{ font: "inherit", ...style }}>
      {children}
    </button>
  );
}
