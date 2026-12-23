import "dotenv/config";
import http from "http";
import { randomBytes } from "crypto";

/*
 * Connects the API to your AdSense account (read only) and prints the lines for backend/.env.
 * Needs ADSENSE_OAUTH_CLIENT_ID and ADSENSE_OAUTH_CLIENT_SECRET in backend/.env first:
 *   1. console.cloud.google.com: enable "AdSense Management API"
 *   2. OAuth consent screen: publish the app ("In production"). In "Testing" Google ends the connection after 7 days
 *   3. Credentials > Create OAuth client ID > Desktop app
 *
 *   npm run connect-adsense
 */

const PORT = 5099;
const REDIRECT = `http://127.0.0.1:${PORT}`;

async function json(url: string, init?: RequestInit) {
  const res = await fetch(url, init);
  const body = (await res.json()) as Record<string, unknown>;
  if (!res.ok) throw new Error(JSON.stringify(body.error_description ?? body.error ?? body));
  return body;
}

async function main() {
  const id = process.env.ADSENSE_OAUTH_CLIENT_ID;
  const secret = process.env.ADSENSE_OAUTH_CLIENT_SECRET;
  if (!id || !secret) throw new Error("Put ADSENSE_OAUTH_CLIENT_ID and ADSENSE_OAUTH_CLIENT_SECRET in backend/.env first.");

  const state = randomBytes(16).toString("hex");
  const code = await new Promise<string>((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const q = new URL(req.url ?? "/", REDIRECT).searchParams;
      if (q.get("state") !== state) { res.writeHead(404).end(); return; }
      res.end("Done. You can close this tab and go back to the terminal.");
      server.close();
      const c = q.get("code");
      if (c) resolve(c); else reject(new Error(`Google said: ${q.get("error")}`));
    }).on("error", reject).listen(PORT, "127.0.0.1", () => {
      const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
      url.search = new URLSearchParams({
        client_id: id, redirect_uri: REDIRECT, response_type: "code", state,
        scope: "https://www.googleapis.com/auth/adsense.readonly", access_type: "offline", prompt: "consent",
      }).toString();
      console.log(`\nOpen this address and sign in with the Google account of your AdSense:\n\n${url}\n`);
    });
  });

  const token = await json("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({ code, client_id: id, client_secret: secret, redirect_uri: REDIRECT, grant_type: "authorization_code" }),
  });
  if (!token.refresh_token) throw new Error("Google sent no refresh token. Run this again.");
  const { accounts } = await json("https://adsense.googleapis.com/v2/accounts", { headers: { Authorization: `Bearer ${token.access_token}` } });
  const names = ((accounts ?? []) as { name: string }[]).map((a) => a.name);
  if (!names.length) throw new Error("This Google account has no AdSense account.");

  console.log("\nAdd these lines to backend/.env and restart the API. Keep them secret:\n");
  console.log(`ADSENSE_REFRESH_TOKEN=${token.refresh_token}`);
  console.log(`ADSENSE_ACCOUNT=${names[0]}${names.length > 1 ? `   # or: ${names.slice(1).join(", ")}` : ""}`);
  console.log("ADSENSE_GAME_UNITS=<the game banner ID>,<the game side ID>   # the same IDs as in the player site's settings\n");
}

main().catch((e: Error) => { console.error(`\n${e.message}`); process.exit(1); });
