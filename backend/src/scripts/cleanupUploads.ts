import "dotenv/config";
import mongoose from "mongoose";
import { cleanupUploads } from "../utils/cleanupUploads";

// Lists (default) or deletes uploaded files that no game, submission or category uses.
// Usage: npm run cleanup-uploads            -> dry run, only prints
//        npm run cleanup-uploads -- --apply -> deletes them
(async () => {
  const apply = process.argv.includes("--apply");
  await mongoose.connect(process.env.MONGODB_URI || "mongodb://localhost:27017/managames");
  const r = await cleanupUploads(apply ? "on" : "dry");
  if (r.skippedReason) console.warn(`Skipped: ${r.skippedReason}`);
  for (const d of r.deleted) console.log(`${apply ? "deleted" : "unused "}  ${(d.bytes / 1048576).toFixed(2).padStart(8)} MB  ${d.path}`);
  console.log(`${r.deleted.length} file(s), ${(r.freedBytes / 1048576).toFixed(1)} MB ${apply ? "freed" : "can be freed (run with --apply to delete)"}`);
  console.log("Files uploaded in the last 24 hours are always kept.");
  await mongoose.disconnect();
})().catch((err) => { console.error(err); process.exit(1); });
