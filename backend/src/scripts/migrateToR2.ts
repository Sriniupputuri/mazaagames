import "dotenv/config";
import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import { GAMES_DIR, UPLOADS_DIR } from "../utils/gameZip";
import { isRemote, publishBuild, publishMedia, gameUrl } from "../utils/storage";

/*
 * Copies files that are still on local disk (backend/uploads/) into the R2 bucket and
 * rewrites the URLs that point at them in games, submissions and categories.
 *
 *   npm run migrate-to-r2             dry run: lists what would be copied and changed
 *   npm run migrate-to-r2 -- --apply  copies the files and updates the database
 *
 * Needs STORAGE_DRIVER=r2 and the R2_* / *_PUBLIC_URL settings. Local files are kept;
 * once nothing points at them, the daily cleanup (UPLOAD_CLEANUP=on) or
 * `npm run cleanup-uploads -- --apply` deletes them after 24 hours.
 * Safe to run again: anything already moved no longer has a /uploads/ URL.
 */

const COLLECTIONS = ["games", "submissions", "categories"];
const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const LOCAL_URL = new RegExp(
  `https?://[^\\s"'/]+/uploads/(?:games/(${UUID})/([^\\s"'?#]+)|((?:videos/)?${UUID}\\.[a-z0-9]+))`, "gi"
);

const apply = process.argv.includes("--apply");
const moved = new Map<string, string | null>(); // old URL -> new URL (null = local file missing)
const missing: string[] = [];

async function newUrlFor(oldUrl: string, folder?: string, entryEnc?: string, mediaRel?: string): Promise<string | null> {
  if (moved.has(oldUrl)) return moved.get(oldUrl)!;
  let url: string | null = null;
  if (folder && entryEnc) {
    const entry = decodeURIComponent(entryEnc);
    if (fs.existsSync(path.join(GAMES_DIR, folder, entry))) {
      if (apply) await publishBuild(folder, entry, { keepLocal: true });
      url = gameUrl("", folder, entry);
    }
  } else if (mediaRel) {
    const file = path.join(UPLOADS_DIR, mediaRel);
    if (fs.existsSync(file)) {
      url = apply ? await publishMedia("", file, { keepLocal: true }) : `(media)/media/${mediaRel}`;
    }
  }
  if (!url) missing.push(oldUrl);
  moved.set(oldUrl, url);
  return url;
}

/** Returns a copy of value with every local upload URL replaced. */
async function rewrite(value: unknown): Promise<unknown> {
  if (typeof value === "string") {
    let out = value;
    for (const m of value.matchAll(LOCAL_URL)) {
      const url = await newUrlFor(m[0], m[1], m[2], m[3]);
      if (url) out = out.replace(m[0], url);
    }
    return out;
  }
  if (Array.isArray(value)) return Promise.all(value.map(rewrite));
  if (value && typeof value === "object" && value.constructor === Object) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = await rewrite(v);
    return out;
  }
  return value; // ObjectId, Date, numbers...
}

(async () => {
  if (!isRemote()) throw new Error("Set STORAGE_DRIVER=r2 (and the R2 settings) in backend/.env first");
  await mongoose.connect(process.env.MONGODB_URI || "mongodb://localhost:27017/managames");
  const db = mongoose.connection.db!;
  let changedDocs = 0;

  for (const name of COLLECTIONS) {
    for await (const doc of db.collection(name).find({})) {
      const set: Record<string, unknown> = {};
      for (const [field, value] of Object.entries(doc)) {
        if (field === "_id") continue;
        const next = await rewrite(value);
        if (JSON.stringify(next) !== JSON.stringify(value)) set[field] = next;
      }
      if (!Object.keys(set).length) continue;
      changedDocs++;
      console.log(`${apply ? "updated" : "would update"}  ${name}/${doc._id}  fields: ${Object.keys(set).join(", ")}`);
      if (apply) await db.collection(name).updateOne({ _id: doc._id }, { $set: set });
    }
  }

  const ok = [...moved.values()].filter(Boolean).length;
  console.log(`\n${ok} file(s)/build(s) ${apply ? "copied to R2" : "to copy"}, ${changedDocs} document(s) ${apply ? "updated" : "to update"}.`);
  if (missing.length) {
    console.log(`${missing.length} URL(s) point at local files that no longer exist and were left unchanged:`);
    for (const u of missing) console.log(`  ${u}`);
  }
  if (!apply) console.log("Dry run. Run with --apply to copy the files and update the database.");
  await mongoose.disconnect();
})().catch((err) => { console.error(err); process.exit(1); });
