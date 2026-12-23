import "dotenv/config";
import path from "path";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";

import authRoutes     from "./routes/auth";
import gameRoutes     from "./routes/games";
import userRoutes     from "./routes/users";
import adminRoutes    from "./routes/admin";
import categoryRoutes from "./routes/categories";
import developerRoutes  from "./routes/developer";
import moderationRoutes from "./routes/moderation";
import earningsRoutes from "./routes/earnings";
import { qaInject } from "./utils/qaInject";
import { errorHandler } from "./middleware/errorHandler";
import { scheduleUploadCleanup } from "./utils/cleanupUploads";
import { scheduleAdIncome } from "./utils/adIncome";
import { assertStorageConfig } from "./utils/storage";

// Fail at start-up, not on the first upload, if STORAGE_DRIVER=r2 is missing settings
assertStorageConfig();

const app = express();
// Nginx on the same machine passes the visitor's address on; without this every visitor would
// look like one address (req.ip) and share one limit
app.set("trust proxy", "loopback");

// Uploaded images (thumbnails, etc.) and extracted game ZIPs — served as static files.
// With STORAGE_DRIVER=r2 new uploads go to the bucket and its CDN instead; this keeps
// serving files that were uploaded before the switch (until migrate-to-r2 moves them).
// Pre-compressed game builds (e.g. Unity WebGL "*.wasm.br", "*.data.gz") need a
// Content-Encoding header and the content type of the inner file.
const INNER_TYPES: Record<string, string> = {
  ".js": "application/javascript",
  ".wasm": "application/wasm",
  ".json": "application/json",
  ".data": "application/octet-stream",
  ".unityweb": "application/octet-stream",
};
// Registered BEFORE the restrictive API CORS policy below: uploaded games load
// their own scripts as `crossorigin` modules, so the browser sends an Origin
// header (the API's own origin, or "null") that the API allow-list rejects.
// These are public static files sent without credentials, so any origin may read them.
// The QA tool loads games with ?mazaa_qa=1 to get an error reporter injected (see qaInject)
app.use("/uploads/games", cors(), qaInject);
app.use(
  "/uploads",
  cors(),
  express.static(path.join(__dirname, "..", "uploads"), {
    setHeaders: (res, filePath) => {
      const lower = filePath.toLowerCase();
      const encoding = lower.endsWith(".br") ? "br" : lower.endsWith(".gz") ? "gzip" : null;
      if (encoding) {
        const inner = lower.slice(0, lower.lastIndexOf("."));
        const ext = path.extname(inner);
        res.setHeader("Content-Encoding", encoding);
        res.setHeader("Content-Type", INNER_TYPES[ext] ?? "application/octet-stream");
      } else if (lower.endsWith(".unityweb")) {
        res.setHeader("Content-Type", "application/octet-stream");
      }
    },
  })
);

// Middleware
// Three frontends call this API: the player site, the developer portal and the admin panel.
// FRONTEND_URL, DEVELOPER_URL and ADMIN_URL are their live origins; CORS_ORIGINS can add more
// (comma-separated). The localhost ports are the dev servers; https://localhost:3000 is there
// because Facebook Login requires HTTPS even in local dev.
const allowedOrigins = [
  process.env.FRONTEND_URL,
  process.env.DEVELOPER_URL,
  process.env.ADMIN_URL,
  ...(process.env.CORS_ORIGINS ?? "").split(","),
  "http://localhost:3000",
  "https://localhost:3000",
  "http://localhost:3001",
  "http://localhost:3002",
]
  .map((o) => o?.trim().replace(/\/+$/, ""))
  .filter((o): o is string => Boolean(o));
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) callback(null, true);
      else callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);
app.use(express.json());

// Development only: one line per API request (who asked, what, the answer, how long),
// to spot pages that call the API too often. Never runs on the live server.
if (process.env.NODE_ENV !== "production") {
  app.use((req, res, next) => {
    const start = Date.now();
    res.on("finish", () => {
      const from = (req.headers.origin ?? "-").replace(/^https?:\/\//, "");
      console.log(`[req] ${new Date().toISOString().slice(11, 23)} ${from} ${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms`);
    });
    next();
  });
}

// Routes
app.use("/api/auth",       authRoutes);
app.use("/api/games",      gameRoutes);
app.use("/api/users",      userRoutes);
app.use("/api/admin/submissions", moderationRoutes); // before /api/admin so it isn't shadowed
app.use("/api/admin/earnings", earningsRoutes);
app.use("/api/admin",      adminRoutes);
app.use("/api/developer",  developerRoutes);
app.use("/api/categories", categoryRoutes);

app.get("/health", (_req, res) => res.json({ status: "ok" }));

// Must be registered after all routes — catches errors forwarded via asyncHandler
// and turns them into JSON responses instead of crashing the process.
app.use(errorHandler);

// Connect to MongoDB then start server
const PORT = Number(process.env.PORT) || 5000;
const MONGO_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/managames";

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
    app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
    // Finds uploaded files nothing refers to any more (logs only unless UPLOAD_CLEANUP=on)
    scheduleUploadCleanup();
    // Reads the ad income from AdSense, if it is connected
    scheduleAdIncome();
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err);
    process.exit(1);
  });

export default app;
