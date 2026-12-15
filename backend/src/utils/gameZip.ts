import fs from "fs";
import path from "path";
import crypto from "crypto";
import { pipeline } from "stream/promises";
import yauzl from "yauzl";

export const UPLOADS_DIR = path.join(__dirname, "..", "..", "uploads");
export const GAMES_DIR = path.join(UPLOADS_DIR, "games");

// Limits on what a single game ZIP may expand to (guards against zip bombs).
const MAX_TOTAL_UNCOMPRESSED = 500 * 1024 * 1024; // 500 MB
const MAX_ENTRIES = 5000;

export class GameZipError extends Error {}

function openZip(file: string): Promise<yauzl.ZipFile> {
  return new Promise((resolve, reject) => {
    yauzl.open(file, { lazyEntries: true, autoClose: true }, (err, zip) => {
      if (err || !zip) reject(new GameZipError("The file is not a valid ZIP archive"));
      else resolve(zip);
    });
  });
}

function openEntryStream(zip: yauzl.ZipFile, entry: yauzl.Entry): Promise<NodeJS.ReadableStream> {
  return new Promise((resolve, reject) => {
    zip.openReadStream(entry, (err, stream) => (err || !stream ? reject(err) : resolve(stream)));
  });
}

/**
 * Turns a ZIP entry name into a safe relative path, or null if the entry
 * should be skipped. Throws on paths that try to escape the target folder.
 */
function safeRelativePath(name: string): string | null {
  const normalized = name.replace(/\\/g, "/");
  if (normalized.startsWith("__MACOSX/") || normalized.split("/").pop() === ".DS_Store") return null;
  if (normalized.startsWith("/") || /^[a-zA-Z]:/.test(normalized)) {
    throw new GameZipError(`ZIP contains an absolute path: ${name}`);
  }
  const parts = normalized.split("/").filter((p) => p && p !== ".");
  if (parts.some((p) => p === "..")) throw new GameZipError(`ZIP contains an unsafe path: ${name}`);
  return parts.length ? parts.join("/") : null;
}

/**
 * Extracts a game ZIP into uploads/games/<uuid>/ and returns the folder id
 * plus the path (relative to that folder) of the game's index.html.
 * On any failure the partially-extracted folder is removed.
 */
export async function extractGameZip(zipPath: string): Promise<{ folder: string; entry: string }> {
  const folder = crypto.randomUUID();
  const dest = path.join(GAMES_DIR, folder);
  await fs.promises.mkdir(dest, { recursive: true });

  try {
    const zip = await openZip(zipPath);
    const htmlFiles: string[] = [];
    let total = 0;
    let count = 0;

    await new Promise<void>((resolve, reject) => {
      const fail = (err: unknown) => { zip.close(); reject(err); };

      // yauzl's own validation (bad paths, size mismatches, corrupt data) surfaces here
      zip.on("error", (e: Error) => fail(new GameZipError(`Invalid ZIP: ${e.message}`)));
      zip.on("end", () => resolve());
      zip.on("entry", async (entry: yauzl.Entry) => {
        try {
          if (++count > MAX_ENTRIES) throw new GameZipError(`ZIP has more than ${MAX_ENTRIES} files`);

          const rel = safeRelativePath(entry.fileName);
          if (!rel || entry.fileName.endsWith("/")) { zip.readEntry(); return; }

          // Skip symlinks (unix mode stored in the upper 16 bits)
          const mode = (entry.externalFileAttributes >>> 16) & 0o170000;
          if (mode === 0o120000) { zip.readEntry(); return; }

          total += entry.uncompressedSize;
          if (total > MAX_TOTAL_UNCOMPRESSED) {
            throw new GameZipError("ZIP contents are too large (max 500 MB unpacked)");
          }

          const target = path.resolve(dest, rel);
          if (!target.startsWith(dest + path.sep)) throw new GameZipError(`ZIP contains an unsafe path: ${entry.fileName}`);

          await fs.promises.mkdir(path.dirname(target), { recursive: true });
          // yauzl validates that the real decompressed size matches the header
          await pipeline(await openEntryStream(zip, entry), fs.createWriteStream(target));

          if (path.basename(rel).toLowerCase() === "index.html") htmlFiles.push(rel);
          zip.readEntry();
        } catch (err) {
          fail(err instanceof GameZipError ? err : new GameZipError(`Could not extract ${entry.fileName}: ${(err as Error).message}`));
        }
      });
      zip.readEntry();
    });

    if (htmlFiles.length === 0) throw new GameZipError("No index.html found in the ZIP");
    // Prefer the shallowest index.html (handles exports wrapped in one top folder)
    htmlFiles.sort((a, b) => a.split("/").length - b.split("/").length);
    return { folder, entry: htmlFiles[0] };
  } catch (err) {
    await fs.promises.rm(dest, { recursive: true, force: true });
    throw err;
  }
}
