// The invite code from a link like https://developer.../?ref=ABCD2345. It is kept for 30 days,
// so it still counts after signing up, signing in with Google, or coming back later.
const KEY = "mg_invite";
const DAYS = 30;

export function rememberInvite() {
  const code = new URLSearchParams(window.location.search).get("ref")?.trim().toUpperCase();
  if (code && /^[A-Z0-9]{8}$/.test(code)) {
    try { localStorage.setItem(KEY, JSON.stringify({ code, at: Date.now() })); } catch { /* storage is off */ }
  }
}

export function invite(): string | undefined {
  try {
    const { code, at } = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return Date.now() - at < DAYS * 86_400_000 ? code : undefined;
  } catch {
    return undefined;
  }
}

export function forgetInvite() {
  try { localStorage.removeItem(KEY); } catch { /* storage is off */ }
}
