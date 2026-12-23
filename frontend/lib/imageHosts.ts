/**
 * Servers whose pictures Next.js may resize (next.config.ts allows exactly these).
 * Pictures from any other server still show, just at their original size.
 */
export const IMAGE_HOSTS = ["cdn.mazaagames.com", "img.gamedistribution.com"];

export function canResize(src: string): boolean {
  try {
    const url = new URL(src);
    return url.protocol === "https:" && !url.port && IMAGE_HOSTS.includes(url.hostname);
  } catch {
    return false;
  }
}
