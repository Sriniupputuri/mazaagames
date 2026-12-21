import "dotenv/config";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { UPLOADS_DIR } from "../utils/gameZip";
import { assertStorageConfig, deleteRemoteKeys, isRemote, listRemote, publishMedia } from "../utils/storage";

/*
 * Checks the R2 setup end to end, without touching the database:
 *   1. the settings in backend/.env are complete
 *   2. the API token can write to and list the bucket
 *   3. the file can be downloaded from the public URL (r2.dev or your CDN domain)
 *      with the Cache-Control and CORS headers games need
 * The test file is deleted again at the end.
 *
 *   npm run check-r2
 */

const ok = (msg: string) => console.log(`  ✓ ${msg}`);
const bad = (msg: string) => { console.log(`  ✗ ${msg}`); process.exitCode = 1; };

async function main() {
  if (!isRemote()) {
    console.log("STORAGE_DRIVER is not r2 in backend/.env, so there is nothing to check.");
    process.exitCode = 1;
    return;
  }

  console.log("1. Settings");
  assertStorageConfig(); // throws with the missing names
  ok("all R2 settings are present");

  console.log("2. Upload with the API token");
  const name = `r2-check-${crypto.randomUUID()}.txt`;
  const body = `Mazaa Games R2 check ${new Date().toISOString()}`;
  const local = path.join(UPLOADS_DIR, name);
  await fs.promises.mkdir(UPLOADS_DIR, { recursive: true });
  await fs.promises.writeFile(local, body);
  const key = `media/${name}`;
  let url: string;
  try {
    url = await publishMedia("http://localhost", local); // deletes the local copy
    ok(`uploaded ${key}`);
  } catch (e) {
    bad(`upload failed: ${(e as Error).message}`);
    console.log("    Check R2_ACCOUNT_ID, the access key pair, R2_BUCKET, and that the token has Object Read & Write on this bucket.");
    return;
  }

  try {
    const listed = await listRemote("media/r2-check-");
    if (listed.some((o) => o.key === key)) ok("the token can list the bucket");
    else bad("the file was uploaded but listing did not show it");

    console.log(`3. Download from the public URL`);
    console.log(`    ${url}`);
    const res = await fetch(url, { headers: { Origin: "null" } });
    if (!res.ok) {
      bad(`got HTTP ${res.status}`);
      if (res.status === 401 || res.status === 403 || res.status === 404) {
        console.log("    Public access is probably off. In the bucket's Settings, turn on the r2.dev URL (or connect a custom domain),");
        console.log("    and make sure MEDIA_PUBLIC_URL is exactly that address, with no trailing slash.");
      }
      return;
    }
    const text = await res.text();
    if (text === body) ok("the content matches");
    else bad("the content does not match what was uploaded");

    const cache = res.headers.get("cache-control") ?? "";
    if (cache.includes("max-age=31536000")) ok(`Cache-Control: ${cache}`);
    else bad(`Cache-Control is "${cache}", expected a one-year max-age`);

    const cors = res.headers.get("access-control-allow-origin");
    if (cors === "*" || cors === "null") ok(`CORS: access-control-allow-origin ${cors}`);
    else bad("no CORS header. Add the CORS policy from PROJECT_GUIDE.md (R2 setup, step 3), or games that load scripts as crossorigin will break.");

    const status = res.headers.get("cf-cache-status");
    if (status) console.log(`    (cf-cache-status: ${status})`);
  } finally {
    await deleteRemoteKeys([key]).then(() => ok("test file deleted"), (e) => bad(`could not delete ${key}: ${(e as Error).message}`));
  }

  console.log(process.exitCode ? "\nSome checks failed." : "\nR2 is ready. Restart the backend so new uploads go to R2.");
}

main().catch((e) => { console.error(`\n  ✗ ${(e as Error).message}`); process.exitCode = 1; });
