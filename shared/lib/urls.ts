// Where each Mazaa Games frontend lives. The three apps are separate sites, so links
// from one to another must be absolute. Set these in each app's .env.local / build env.
//   Player site:      NEXT_PUBLIC_SITE_URL       e.g. https://mazaagames.com
//   Developer portal: NEXT_PUBLIC_DEVELOPER_URL  e.g. https://developers.mazaagames.com
//   Admin panel:      NEXT_PUBLIC_ADMIN_URL      e.g. https://admin.mazaagames.com
// (Written out in full so Next.js can inline them at build time.)

const trim = (u: string) => u.replace(/\/+$/, "");

export const SITE_URL = trim(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000");
export const DEVELOPER_URL = trim(process.env.NEXT_PUBLIC_DEVELOPER_URL || "http://localhost:3001");
export const ADMIN_URL = trim(process.env.NEXT_PUBLIC_ADMIN_URL || "http://localhost:3002");

/** Absolute link to a page on the player site, e.g. siteUrl(`/games/${slug}`). */
export const siteUrl = (path = "/") => `${SITE_URL}${path}`;
