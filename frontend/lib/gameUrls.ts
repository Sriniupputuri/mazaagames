/*
 * Uploaded games and media live either on the API server (/uploads/...) or, with
 * STORAGE_DRIVER=r2 on the backend, in a bucket behind a CDN (/games/<id>/..., /media/...).
 *
 * The error reporters reach the game differently in each case:
 *   - local: the API adds them on request when the URL has ?mythri_qa=1 or ?mythri_live=1
 *   - CDN:   they are written into the files at upload time. index.html already has the
 *            live reporter; __mythri-qa.html next to it has the QA reporter.
 */

const LOCAL_GAME = "/uploads/games/";
const CDN_GAME = /\/games\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\//i;
const CDN_MEDIA = /\/media\/(?:videos\/)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[a-z0-9]+$/i;
const QA_PAGE = "__mythri-qa.html";

const withQuery = (url: string, q: string) => `${url}${url.includes("?") ? "&" : "?"}${q}`;

/** A game build uploaded to Mythri (not an external embed URL). */
export const isHostedGame = (url: string) => url.includes(LOCAL_GAME) || CDN_GAME.test(url);

/** An image or video uploaded to Mythri (not an external URL). */
export const isUploadedMedia = (url: string) => url.includes("/uploads/") || CDN_MEDIA.test(url);

/** URL the public player loads, with the small live error reporter. */
export function liveGameUrl(url: string): string {
  return url.includes(LOCAL_GAME) ? withQuery(url, "mythri_live=1") : url;
}

/** URL the QA tool loads, with the full QA reporter. `run` forces a fresh load. */
export function qaGameUrl(url: string, run: number | string): string {
  if (url.includes(LOCAL_GAME) || !CDN_GAME.test(url)) return withQuery(url, `mythri_qa=1&run=${run}`);
  const clean = url.split(/[?#]/)[0];
  return `${clean.slice(0, clean.lastIndexOf("/") + 1)}${QA_PAGE}?run=${run}`;
}
