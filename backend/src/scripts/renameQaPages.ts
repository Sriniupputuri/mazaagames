import "dotenv/config";
import path from "path";
import { LEGACY_QA_PAGE, QA_PAGE, assertStorageConfig, copyRemoteObject, isRemote, listRemote } from "../utils/storage";

/*
 * The site was renamed from Mythri Games to Mazaa Games, and the QA tool now opens
 * games/<buildId>/<dir>/__mazaa-qa.html. Builds uploaded before the rename only have
 * __mythri-qa.html, so this copies each of those to the new name next to it.
 * The old file is kept (it costs a few KB) and deleted with its build later.
 *
 *   npm run rename-qa-pages               lists what it would copy
 *   npm run rename-qa-pages -- --apply    copies
 *
 * Running it again copies nothing. Only needed with STORAGE_DRIVER=r2: in local
 * mode the API adds the reporter on request and there is no QA page file.
 */

async function main() {
  if (!isRemote()) {
    console.log("STORAGE_DRIVER is not r2, so there are no QA pages to rename.");
    return;
  }
  assertStorageConfig();
  const apply = process.argv.includes("--apply");

  const keys = new Set((await listRemote("games/")).map((o) => o.key));
  const todo: { from: string; to: string }[] = [];
  for (const key of keys) {
    if (path.posix.basename(key) !== LEGACY_QA_PAGE) continue;
    const to = path.posix.join(path.posix.dirname(key), QA_PAGE);
    if (!keys.has(to)) todo.push({ from: key, to });
  }

  if (!todo.length) {
    console.log("Nothing to do: every build already has " + QA_PAGE + ".");
    return;
  }
  for (const { from, to } of todo) {
    console.log(`${apply ? "copy" : "would copy"}  ${from}  ->  ${to}`);
    if (apply) await copyRemoteObject(from, to);
  }
  console.log(`\n${todo.length} QA page(s) ${apply ? "copied" : "to copy. Run again with -- --apply to copy them"}.`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
