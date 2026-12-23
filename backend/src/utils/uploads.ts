import fs from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";
import multer from "multer";
import sharp from "sharp";
import { Request, Response } from "express";
import { UPLOADS_DIR } from "./gameZip";
import { publishMedia, gameUrl } from "./storage";

export class UploadError extends Error {}

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
export const MAX_ZIP_BYTES = 300 * 1024 * 1024;
const VIDEO_TYPES: Record<string, string> = {
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "video/ogg": ".ogv",
  "video/quicktime": ".mov",
};
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

const imageUpload = multer({
  storage: multer.diskStorage({
    destination: UPLOADS_DIR,
    filename: (_req, file, cb) => {
      cb(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
      cb(new UploadError("Only JPEG, PNG, WEBP or GIF images are allowed"));
      return;
    }
    cb(null, true);
  },
});

// Preview videos (trailers) are stored next to the images, under uploads/videos.
const VIDEOS_DIR = path.join(UPLOADS_DIR, "videos");
fs.mkdirSync(VIDEOS_DIR, { recursive: true });

const videoUpload = multer({
  storage: multer.diskStorage({
    destination: VIDEOS_DIR,
    filename: (_req, file, cb) => {
      cb(null, `${crypto.randomUUID()}${VIDEO_TYPES[file.mimetype] ?? ".mp4"}`);
    },
  }),
  limits: { fileSize: MAX_VIDEO_BYTES },
  fileFilter: (_req, file, cb) => {
    if (!VIDEO_TYPES[file.mimetype]) {
      cb(new UploadError("Only MP4, WEBM, OGG or MOV videos are allowed"));
      return;
    }
    cb(null, true);
  },
});

// Game ZIPs go to a temp file; callers extract them and then delete the temp file.
const zipUpload = multer({
  storage: multer.diskStorage({
    destination: os.tmpdir(),
    filename: (_req, _file, cb) => cb(null, `mazaa-game-${crypto.randomUUID()}.zip`),
  }),
  limits: { fileSize: MAX_ZIP_BYTES },
  fileFilter: (_req, file, cb) => {
    if (path.extname(file.originalname).toLowerCase() !== ".zip") {
      cb(new UploadError("Only .zip files are allowed"));
      return;
    }
    cb(null, true);
  },
});

function run(mw: ReturnType<multer.Multer["single"]>, req: Request, res: Response, what: string, limit: string) {
  return new Promise<Express.Multer.File>((resolve, reject) => {
    mw(req, res, (err: unknown) => {
      if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") reject(new UploadError(`File is too large (max ${limit})`));
      else if (err instanceof UploadError) reject(err);
      else if (err) reject(new UploadError(err instanceof Error ? err.message : "Upload failed"));
      else if (!req.file) reject(new UploadError(`No ${what} provided`));
      else resolve(req.file);
    });
  });
}

const apiOrigin = (req: Request) => `${req.protocol}://${req.get("host")}`;

const MAX_IMAGE_SIDE = 1280;

/**
 * Turns an uploaded picture into a WebP of at most 1280 px a side (animated GIFs stay animated)
 * and deletes the original. Returns the path of the file to publish: the original if it was smaller.
 */
export async function shrinkImage(file: string): Promise<string> {
  const { dir, name } = path.parse(file);
  const out = path.join(dir, `${name}.webp`);
  try {
    // Read into memory: on Windows sharp would otherwise keep the file open, and it could not be deleted
    const input = await fs.promises.readFile(file);
    const { pages = 1 } = await sharp(input).metadata();
    const image = sharp(input, { animated: pages > 1 });
    if (pages === 1) image.rotate(); // photos: apply the camera's rotation, which WebP would lose
    const small = await image
      .resize({ width: MAX_IMAGE_SIDE, height: MAX_IMAGE_SIDE, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
    if (small.length >= input.length) return file;
    await fs.promises.writeFile(out, small);
    if (out !== path.normalize(file)) await fs.promises.rm(file, { force: true });
    return out;
  } catch {
    await fs.promises.rm(file, { force: true }).catch(() => {});
    throw new UploadError("This image could not be read. Try another file.");
  }
}

/** Receives the "image" field, shrinks it and returns its public URL (on the media CDN when STORAGE_DRIVER=r2). */
export async function receiveImage(req: Request, res: Response): Promise<string> {
  const file = await run(imageUpload.single("image"), req, res, "image file", "5 MB");
  return publishMedia(apiOrigin(req), await shrinkImage(file.path));
}

/** Receives the "video" field (a preview trailer) and returns its public URL. */
export async function receiveVideo(req: Request, res: Response): Promise<string> {
  const file = await run(videoUpload.single("video"), req, res, "video file", "100 MB");
  return publishMedia(apiOrigin(req), file.path);
}

/** Receives the "game" ZIP field into a temp file. */
export function receiveZip(req: Request, res: Response): Promise<Express.Multer.File> {
  return run(zipUpload.single("game"), req, res, "ZIP file", "300 MB");
}

export function publicGameUrl(req: Request, folder: string, entry: string): string {
  return gameUrl(apiOrigin(req), folder, entry);
}
