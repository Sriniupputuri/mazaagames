import fs from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";
import { Readable } from "stream";
import { pipeline } from "stream/promises";
import mime from "mime-types";
import {
  S3Client, PutObjectCommand, GetObjectCommand, ListObjectsV2Command, DeleteObjectsCommand, CopyObjectCommand,
} from "@aws-sdk/client-s3";
import { GAMES_DIR, UPLOADS_DIR } from "./gameZip";
import { injectReporter } from "./qaInject";

/*
 * Where uploaded files live.
 *
 *   STORAGE_DRIVER=local (default)  files stay in backend/uploads/ and Express serves them.
 *   STORAGE_DRIVER=r2               files go to a Cloudflare R2 bucket (or any S3-compatible
 *                                   bucket) and players load them from its CDN domains.
 *
 * Bucket layout (R2):
 *   games/<buildId>/...                 one folder per uploaded build; never changed after upload
 *   games/<buildId>/<dir>/__mazaa-qa.html    copy of the entry page with the QA reporter
 *   media/<uuid>.<ext>                  thumbnails and other images
 *   media/videos/<uuid>.<ext>           preview trailers
 *
 * A CDN serves files exactly as stored, so the error reporters that qaInject adds on
 * request in local mode are written into the HTML once, at upload time:
 *   - the entry index.html gets the small live reporter (used by the public player)
 *   - __mazaa-qa.html next to it gets the full QA reporter (used by the QA tool)
 */

export const QA_PAGE = "__mazaa-qa.html";
/** The QA page's name before the rebrand. Builds uploaded earlier may still have it. */
export const LEGACY_QA_PAGE = "__mythri-qa.html";
const isQaPage = (name: string) => {
  const base = path.posix.basename(name.replace(/\\/g, "/"));
  return base === QA_PAGE || base === LEGACY_QA_PAGE;
};

const env = (k: string) => (process.env[k] || "").trim();
const trimSlash = (s: string) => s.replace(/\/+$/, "");

export function storageDriver(): "local" | "r2" {
  return env("STORAGE_DRIVER").toLowerCase() === "r2" ? "r2" : "local";
}
export const isRemote = () => storageDriver() === "r2";

function mediaBase() {
  const v = trimSlash(env("MEDIA_PUBLIC_URL"));
  if (!v) throw new Error("MEDIA_PUBLIC_URL is not set (needed when STORAGE_DRIVER=r2)");
  return v;
}
function gamesBase() {
  return trimSlash(env("GAMES_PUBLIC_URL")) || mediaBase();
}

let client: S3Client | null = null;
function s3(): S3Client {
  if (client) return client;
  const missing = ["R2_BUCKET", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY"].filter((k) => !env(k));
  if (!env("R2_ENDPOINT") && !env("R2_ACCOUNT_ID")) missing.push("R2_ACCOUNT_ID (or R2_ENDPOINT)");
  if (missing.length) throw new Error(`STORAGE_DRIVER=r2 but these are not set: ${missing.join(", ")}`);
  client = new S3Client({
    region: env("R2_REGION") || "auto",
    endpoint: env("R2_ENDPOINT") || `https://${env("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: env("R2_ACCESS_KEY_ID"), secretAccessKey: env("R2_SECRET_ACCESS_KEY") },
    // R2 does not support every checksum the newest SDKs send by default
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
  return client;
}
const bucket = () => env("R2_BUCKET");

/** Checks the configuration at start-up so a typo fails loudly instead of on the first upload. */
export function assertStorageConfig(): void {
  if (!isRemote()) return;
  s3();
  mediaBase();
  console.log(`Storage: R2 bucket "${bucket()}", media ${mediaBase()}, games ${gamesBase()}`);
}

// ---------------------------------------------------------------- headers

// Pre-compressed builds (Unity "*.wasm.br", "*.data.gz") need Content-Encoding and the
// content type of the file inside.
const INNER_TYPES: Record<string, string> = {
  ".js": "application/javascript",
  ".mjs": "application/javascript",
  ".wasm": "application/wasm",
  ".json": "application/json",
  ".data": "application/octet-stream",
  ".unityweb": "application/octet-stream",
  ".symbols.json": "application/json",
};

export function headersFor(rel: string): { ContentType: string; ContentEncoding?: string; CacheControl: string } {
  const lower = rel.toLowerCase();
  const enc = lower.endsWith(".br") ? "br" : lower.endsWith(".gz") ? "gzip" : undefined;
  const name = enc ? lower.slice(0, lower.lastIndexOf(".")) : lower;
  const ext = path.extname(name);
  const type = INNER_TYPES[ext] ?? (mime.contentType(ext) || "application/octet-stream");
  const html = !enc && /\.html?$/.test(name);
  return {
    ContentType: type,
    ...(enc ? { ContentEncoding: enc } : {}),
    // Build folders never change, so everything in them can be cached for a year. HTML
    // gets a short lifetime so a fix to the reporter or a hand-patched page shows up quickly.
    CacheControl: isQaPage(name) ? "no-store"
      : html ? "public, max-age=300"
      : "public, max-age=31536000, immutable",
  };
}

// ---------------------------------------------------------------- low-level R2 helpers

const SMALL_FILE = 16 * 1024 * 1024;

async function putFile(key: string, file: string, headers = headersFor(key)): Promise<void> {
  const { size } = await fs.promises.stat(file);
  // Small files are sent as buffers so the SDK can retry them; big ones are streamed.
  const Body = size <= SMALL_FILE ? await fs.promises.readFile(file) : fs.createReadStream(file);
  await s3().send(new PutObjectCommand({ Bucket: bucket(), Key: key, Body, ContentLength: size, ...headers }));
}

async function putText(key: string, text: string, headers = headersFor(key)): Promise<void> {
  const Body = Buffer.from(text, "utf8");
  await s3().send(new PutObjectCommand({
    Bucket: bucket(), Key: key, Body, ContentLength: Body.length, ...headers,
    ContentType: "text/html; charset=utf-8",
  }));
}

export interface RemoteObject { key: string; size: number; lastModified: Date }

export async function listRemote(prefix: string): Promise<RemoteObject[]> {
  const out: RemoteObject[] = [];
  let ContinuationToken: string | undefined;
  do {
    const page = await s3().send(new ListObjectsV2Command({ Bucket: bucket(), Prefix: prefix, ContinuationToken }));
    for (const o of page.Contents ?? []) {
      if (o.Key) out.push({ key: o.Key, size: o.Size ?? 0, lastModified: o.LastModified ?? new Date(0) });
    }
    ContinuationToken = page.IsTruncated ? page.NextContinuationToken : undefined;
  } while (ContinuationToken);
  return out;
}

export async function deleteRemoteKeys(keys: string[]): Promise<void> {
  for (let i = 0; i < keys.length; i += 1000) {
    const batch = keys.slice(i, i + 1000);
    await s3().send(new DeleteObjectsCommand({
      Bucket: bucket(),
      Delete: { Objects: batch.map((Key) => ({ Key })), Quiet: true },
    }));
  }
}

/** Copies an object inside the bucket, keeping its content type and cache headers. */
export async function copyRemoteObject(from: string, to: string): Promise<void> {
  await s3().send(new CopyObjectCommand({
    Bucket: bucket(),
    CopySource: `${bucket()}/${from.split("/").map(encodeURIComponent).join("/")}`,
    Key: to,
    MetadataDirective: "COPY",
  }));
}

export async function deleteRemotePrefix(prefix: string): Promise<void> {
  if (!prefix.endsWith("/")) throw new Error("Refusing to delete a prefix that is not a folder");
  await deleteRemoteKeys((await listRemote(prefix)).map((o) => o.key));
}

async function inPool<T>(items: T[], size: number, fn: (item: T) => Promise<void>): Promise<void> {
  let next = 0;
  const worker = async () => { while (next < items.length) await fn(items[next++]); };
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, worker));
}

async function walk(dir: string, base = dir): Promise<string[]> {
  const out: string[] = [];
  for (const e of await fs.promises.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p, base)));
    else if (e.isFile()) out.push(path.relative(base, p).split(path.sep).join("/"));
  }
  return out;
}

// ---------------------------------------------------------------- game builds

const encodePath = (p: string) => p.split("/").map(encodeURIComponent).join("/");

/** The URL players load a build from. */
export function gameUrl(apiOrigin: string, folder: string, entry: string): string {
  return isRemote()
    ? `${gamesBase()}/games/${folder}/${encodePath(entry)}`
    : `${apiOrigin}/uploads/games/${folder}/${encodePath(entry)}`;
}

/**
 * Makes an extracted build (uploads/games/<folder>/) public.
 * Local: nothing to do, Express already serves it.
 * R2: uploads every file with the right headers, writes the reporter pages, and
 * deletes the local copy unless keepLocal is set. On failure the partial upload is removed.
 */
export async function publishBuild(folder: string, entry: string, opts: { keepLocal?: boolean } = {}): Promise<void> {
  if (!isRemote()) return;
  const dir = path.join(GAMES_DIR, folder);
  const prefix = `games/${folder}/`;
  try {
    const files = (await walk(dir)).filter((rel) => !isQaPage(rel));
    await inPool(files, 8, async (rel) => {
      if (rel === entry) return; // written below, with the live reporter
      await putFile(prefix + rel, path.join(dir, rel));
    });
    const html = await fs.promises.readFile(path.join(dir, entry), "utf8");
    const qaKey = prefix + path.posix.join(path.posix.dirname(entry), QA_PAGE);
    await putText(qaKey, injectReporter(html, "qa"));
    await putText(prefix + entry, injectReporter(html, "live"));
  } catch (err) {
    await deleteRemotePrefix(prefix).catch(() => {});
    throw err;
  } finally {
    if (!opts.keepLocal) await fs.promises.rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}

/** If the URL points into an uploaded build (local or R2), deletes that build. */
export async function removeUploadedGame(url: string | undefined | null): Promise<void> {
  const match = url?.match(/\/games\/([0-9a-f-]{36})\//i);
  if (match) await removeBuild(match[1]);
}

/** Deletes a build wherever it is stored. */
export async function removeBuild(folder: string): Promise<void> {
  if (!/^[0-9a-f-]{36}$/i.test(folder)) return;
  await fs.promises.rm(path.join(GAMES_DIR, folder), { recursive: true, force: true }).catch(() => {});
  if (isRemote()) await deleteRemotePrefix(`games/${folder}/`).catch((e) => console.error(`[storage] could not delete games/${folder}/:`, e));
}

/**
 * Runs fn with a local folder that holds the build's files, e.g. to re-run the build checks.
 * Local: the real folder. R2: a temporary download that is deleted afterwards.
 * The R2 copy of the entry page has the live reporter in it; checks treat it as a normal inline script.
 */
export async function withBuildDir<T>(folder: string, fn: (dir: string) => Promise<T>): Promise<T> {
  const local = path.join(GAMES_DIR, folder);
  if (!isRemote() || fs.existsSync(local)) return fn(local);

  const tmp = path.join(os.tmpdir(), `mazaa-build-${crypto.randomUUID()}`);
  const prefix = `games/${folder}/`;
  try {
    const objects = (await listRemote(prefix)).filter((o) => !isQaPage(o.key));
    await inPool(objects, 8, async (o) => {
      const target = path.resolve(tmp, o.key.slice(prefix.length));
      if (!target.startsWith(tmp + path.sep)) return;
      await fs.promises.mkdir(path.dirname(target), { recursive: true });
      const res = await s3().send(new GetObjectCommand({ Bucket: bucket(), Key: o.key }));
      await pipeline(res.Body as Readable, fs.createWriteStream(target));
    });
    await fs.promises.mkdir(tmp, { recursive: true });
    return await fn(tmp);
  } finally {
    await fs.promises.rm(tmp, { recursive: true, force: true }).catch(() => {});
  }
}

// ---------------------------------------------------------------- media (thumbnails, trailers)

/**
 * Makes a file multer just saved under uploads/ (or uploads/videos/) public and returns its URL.
 * R2: uploads it to media/ with a one-year cache and deletes the local copy.
 */
export async function publishMedia(apiOrigin: string, file: string, opts: { keepLocal?: boolean } = {}): Promise<string> {
  const rel = path.relative(UPLOADS_DIR, file).split(path.sep).join("/"); // "<uuid>.png" or "videos/<uuid>.mp4"
  if (!isRemote()) return `${apiOrigin}/uploads/${rel}`;
  try {
    const ext = path.extname(rel).toLowerCase();
    await putFile(`media/${rel}`, file, {
      ContentType: mime.contentType(ext) || "application/octet-stream",
      CacheControl: "public, max-age=31536000, immutable",
    });
  } finally {
    if (!opts.keepLocal) await fs.promises.rm(file, { force: true }).catch(() => {});
  }
  return `${mediaBase()}/media/${rel}`;
}
