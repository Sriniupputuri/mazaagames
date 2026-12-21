import "dotenv/config";
import mongoose from "mongoose";

/*
 * Rewrites URLs saved while testing on the bucket's r2.dev address so they use the
 * custom CDN domains instead. The files stay where they are (same bucket, same keys);
 * only the host in games, submissions and categories changes:
 *
 *   https://pub-<id>.r2.dev/games/...   ->  GAMES_PUBLIC_URL/games/...
 *   https://pub-<id>.r2.dev/media/...   ->  MEDIA_PUBLIC_URL/media/...
 *
 *   npm run rewrite-r2-urls             dry run: lists what would change and checks
 *                                       that each new URL answers on the new domain
 *   npm run rewrite-r2-urls -- --apply  updates the database
 *
 * Set MEDIA_PUBLIC_URL / GAMES_PUBLIC_URL in backend/.env to the custom domains first.
 * --from=https://old-host rewrites another old address instead of any *.r2.dev one.
 * Safe to run again: rewritten URLs no longer match.
 */

const COLLECTIONS = ["games", "submissions", "categories"];
const apply = process.argv.includes("--apply");
const from = process.argv.find((a) => a.startsWith("--from="))?.slice("--from=".length).replace(/\/+$/, "");

const trimSlash = (s: string | undefined) => (s ?? "").trim().replace(/\/+$/, "");
const mediaBase = trimSlash(process.env.MEDIA_PUBLIC_URL);
const gamesBase = trimSlash(process.env.GAMES_PUBLIC_URL) || mediaBase;

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const oldHost = from ? escape(from) : "https://pub-[0-9a-z]+\\.r2\\.dev";
const OLD_URL = new RegExp(`${oldHost}/(games|media)/`, "gi");

const rewritten = new Set<string>();

/** Returns a copy of value with every old-host URL moved to the new domains. */
function rewrite(value: unknown): unknown {
  if (typeof value === "string") {
    return value.replace(OLD_URL, (_m, kind: string) => {
      const base = kind.toLowerCase() === "games" ? gamesBase : mediaBase;
      return `${base}/${kind}/`;
    });
  }
  if (Array.isArray(value)) return value.map(rewrite);
  if (value && typeof value === "object" && value.constructor === Object) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = rewrite(v);
    return out;
  }
  return value; // ObjectId, Date, numbers...
}

/** Collects the full new URLs found in a value, to check they answer. */
function collectUrls(value: unknown): void {
  const s = JSON.stringify(value);
  for (const base of new Set([mediaBase, gamesBase])) {
    for (const m of s.matchAll(new RegExp(`${escape(base)}/(?:games|media)/[^\\s"'?#\\\\]+`, "g"))) rewritten.add(m[0]);
  }
}

async function check(url: string): Promise<string> {
  try {
    const res = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(10000) });
    return res.ok ? `ok ${res.status}${res.headers.get("cf-cache-status") ? `, cf-cache-status ${res.headers.get("cf-cache-status")}` : ""}` : `HTTP ${res.status}`;
  } catch (e) {
    return `failed: ${(e as Error).message}`;
  }
}

(async () => {
  if (!mediaBase) throw new Error("Set MEDIA_PUBLIC_URL (and GAMES_PUBLIC_URL) in backend/.env to the custom domains first");
  if (!from && [mediaBase, gamesBase].some((b) => /\.r2\.dev$/i.test(b))) {
    throw new Error("MEDIA_PUBLIC_URL / GAMES_PUBLIC_URL still point at r2.dev. Set them to the custom domains first");
  }
  console.log(`Old address: ${from ?? "any https://pub-*.r2.dev"}`);
  console.log(`New: games -> ${gamesBase}, media -> ${mediaBase}\n`);

  await mongoose.connect(process.env.MONGODB_URI || "mongodb://localhost:27017/managames");
  const db = mongoose.connection.db!;
  let changedDocs = 0;

  for (const name of COLLECTIONS) {
    for await (const doc of db.collection(name).find({})) {
      const set: Record<string, unknown> = {};
      for (const [field, value] of Object.entries(doc)) {
        if (field === "_id") continue;
        const next = rewrite(value);
        if (JSON.stringify(next) !== JSON.stringify(value)) {
          set[field] = next;
          collectUrls(next);
        }
      }
      if (!Object.keys(set).length) continue;
      changedDocs++;
      console.log(`${apply ? "updated" : "would update"}  ${name}/${doc._id}  fields: ${Object.keys(set).join(", ")}`);
      if (apply) await db.collection(name).updateOne({ _id: doc._id }, { $set: set });
    }
  }
  await mongoose.disconnect();

  console.log(`\n${changedDocs} document(s) ${apply ? "updated" : "to update"}.`);

  if (rewritten.size) {
    console.log(`\nChecking ${rewritten.size} new URL(s) on the new domain:`);
    let failed = 0;
    for (const url of rewritten) {
      const result = await check(url);
      if (!result.startsWith("ok")) failed++;
      console.log(`  ${result.startsWith("ok") ? "✓" : "✗"} ${url}  (${result})`);
    }
    if (failed) {
      console.log(`\n${failed} URL(s) did not load. Check the bucket's Custom Domains and DNS${apply ? "" : " before running with --apply"}.`);
      process.exitCode = 1;
    }
  }
  if (!apply) console.log("\nDry run. Run with --apply to update the database.");
})().catch((err) => { console.error(err); process.exit(1); });
