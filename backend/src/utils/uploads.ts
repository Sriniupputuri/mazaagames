import fs from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";
import multer from "multer";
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
    filename: (_req, _file, cb) => cb(null, `mythri-game-${crypto.randomUUID()}.zip`),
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

/** Receives the "image" field and returns its public URL (on the media CDN when STORAGE_DRIVER=r2). */
export async function receiveImage(req: Request, res: Response): Promise<string> {
  const file = await run(imageUpload.single("image"), req, res, "image file", "5 MB");
  return publishMedia(apiOrigin(req), file.path);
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
