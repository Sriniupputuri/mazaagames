import fs from "fs";
import os from "os";
import path from "path";
import mongoose from "mongoose";
import { UPLOADS_DIR, GAMES_DIR } from "./gameZip";
import { isRemote, listRemote, deleteRemoteKeys } from "./storage";

/*
 * Deletes uploaded files that nothing in the database points to any more:
 *   - extracted game builds (uploads/games/<uuid>/), e.g. a ZIP an admin uploaded
 *     in the form and then cancelled, or replaced before saving
 *   - thumbnails and preview videos that were replaced or never saved
 *   - temp ZIPs left behind if the server stopped in the middle of an upload
 *   - with STORAGE_DRIVER=r2, the same kinds of files in the bucket (games/<uuid>/, media/)
 *
 * Every upload is named with a random UUID, so a file is "in use" when its UUID
 * appears anywhere in a game, submission or category document. Files younger than
 * GRACE_MS are never touched, so an upload whose form has not been saved yet is safe.
 *
 * By default the daily job only LOGS what it would delete (UPLOAD_CLEANUP=dry).
 * Set UPLOAD_CLEANUP=on in .env to let it delete, or off to disable it.
 */

const GRACE_MS = 24 * 60 * 60 * 1000;
// Local URLs (/uploads/..., /uploads/games/..., /uploads/videos/...) and R2 URLs (/games/..., /media/..., /media/videos/...)
const UUID_IN_UPLOAD_URL = /\/(?:uploads\/(?:games\/|videos\/)?|games\/|media\/(?:videos\/)?)([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/gi;
const UUID_IN_KEY = /^(?:games\/|media\/(?:videos\/)?)([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i;
const UUID_NAME = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(\.[a-z0-9]+)?$/i;
// Collections whose documents can hold upload URLs
const COLLECTIONS = ["games", "submissions", "categories"];

export interface CleanupResult {
  mode: "on" | "dry";
  deleted: { path: string; bytes: number }[];
  freedBytes: number;
  skippedReason?: string;
}

async function referencedIds(): Promise<{ ids: Set<string>; docCount: number }> {
  const db = mongoose.connection.db;
  if (!db) throw new Error("Database not connected");
  const ids = new Set<string>();
  let docCount = 0;
  for (const name of COLLECTIONS) {
    const cursor = db.collection(name).find({});
    for await (const doc of cursor) {
      docCount++;
      for (const m of JSON.stringify(doc).matchAll(UUID_IN_UPLOAD_URL)) ids.add(m[1].toLowerCase());
    }
  }
  return { ids, docCount };
}

async function sizeOf(p: string): Promise<number> {
  const st = await fs.promises.stat(p);
  if (!st.isDirectory()) return st.size;
  let total = 0;
  for (const e of await fs.promises.readdir(p)) total += await sizeOf(path.join(p, e));
  return total;
}

async function listCandidates(): Promise<{ path: string; id: string }[]> {
  const out: { path: string; id: string }[] = [];
  const scan = async (dir: string, wantDirs: boolean) => {
    const entries = await fs.promises.readdir(dir, { withFileTypes: true }).catch(() => []);
    for (const e of entries) {
      if (e.isDirectory() !== wantDirs) continue;
      const m = e.name.match(UUID_NAME);
      if (m) out.push({ path: path.join(dir, e.name), id: m[1].toLowerCase() });
    }
  };
  await scan(UPLOADS_DIR, false);                    // thumbnails
  await scan(path.join(UPLOADS_DIR, "videos"), false); // preview videos
  await scan(GAMES_DIR, true);                       // extracted builds
  return out;
}

export async function cleanupUploads(mode: "on" | "dry" = "on"): Promise<CleanupResult> {
  const result: CleanupResult = { mode, deleted: [], freedBytes: 0 };
  const now = Date.now();
  const candidates = await listCandidates();
  const { ids, docCount } = await referencedIds();

  // Safety net: an empty database next to existing uploads almost certainly means
  // the server is connected to the wrong database. Deleting would wipe every game.
  if (docCount === 0 && candidates.length > 0) {
    result.skippedReason = "Database has no games, submissions or categories; refusing to delete uploads";
    return result;
  }

  const remove = async (p: string, bytes: number) => {
    result.deleted.push({ path: path.relative(UPLOADS_DIR, p) || p, bytes });
    result.freedBytes += bytes;
    if (mode === "on") await fs.promises.rm(p, { recursive: true, force: true });
  };

  for (const c of candidates) {
    if (ids.has(c.id)) continue;
    const st = await fs.promises.stat(c.path).catch(() => null);
    if (!st || now - st.mtimeMs < GRACE_MS) continue;
    await remove(c.path, await sizeOf(c.path));
  }

  // Bucket objects, grouped by the upload they belong to (a build is many objects).
  // A group is kept if any of its objects is younger than the grace period.
  if (isRemote()) {
    const groups = new Map<string, { keys: string[]; bytes: number; newest: number }>();
    for (const prefix of ["games/", "media/"]) {
      for (const o of await listRemote(prefix)) {
        const m = o.key.match(UUID_IN_KEY);
        if (!m) continue;
        const groupKey = o.key.startsWith("games/") ? `games/${m[1]}/` : o.key;
        const g = groups.get(groupKey) ?? { keys: [], bytes: 0, newest: 0 };
        g.keys.push(o.key);
        g.bytes += o.size;
        g.newest = Math.max(g.newest, o.lastModified.getTime());
        groups.set(groupKey, g);
      }
    }
    if (docCount === 0 && groups.size > 0) {
      result.skippedReason = "Database has no games, submissions or categories; refusing to delete uploads";
      return result;
    }
    for (const [groupKey, g] of groups) {
      const id = groupKey.match(UUID_IN_KEY)![1].toLowerCase();
      if (ids.has(id) || now - g.newest < GRACE_MS) continue;
      result.deleted.push({ path: `r2:${groupKey}`, bytes: g.bytes });
      result.freedBytes += g.bytes;
      if (mode === "on") await deleteRemoteKeys(g.keys);
    }
  }

  // Temp ZIPs from interrupted uploads (multer writes them to the OS temp folder)
  const tmp = os.tmpdir();
  for (const name of await fs.promises.readdir(tmp).catch(() => [] as string[])) {
    if (!/^(?:mazaa|mythri)-game-[0-9a-f-]{36}\.zip$/i.test(name)) continue;
    const p = path.join(tmp, name);
    const st = await fs.promises.stat(p).catch(() => null);
    if (st && now - st.mtimeMs >= GRACE_MS) await remove(p, st.size);
  }

  return result;
}

/** Runs the cleanup shortly after start-up and then once a day. */
export function scheduleUploadCleanup(): void {
  const setting = (process.env.UPLOAD_CLEANUP || "dry").toLowerCase();
  if (setting === "off") return;
  const mode = setting === "on" ? "on" : "dry";

  const run = async () => {
    try {
      const r = await cleanupUploads(mode);
      if (r.skippedReason) console.warn(`[upload cleanup] skipped: ${r.skippedReason}`);
      else if (r.deleted.length) {
        const mb = (r.freedBytes / 1048576).toFixed(1);
        console.log(`[upload cleanup] ${mode === "dry" ? "would delete" : "deleted"} ${r.deleted.length} unused upload(s), ${mb} MB:`,
          r.deleted.map((d) => d.path).join(", "));
      }
    } catch (err) {
      console.error("[upload cleanup] failed:", err);
    }
  };

  setTimeout(run, 60 * 1000).unref();
  setInterval(run, 24 * 60 * 60 * 1000).unref();
}
