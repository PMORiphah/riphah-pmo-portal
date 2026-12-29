// Makes a copy of PMO Sync that works as soon as it is loaded: the extension's files and a key of its own (portal.json), as one zip.
//   node tools/ps-sync/pack.mjs <zip to write> [name of the copy]
// It prints the line for the portal's list of keys (table epdd_state, row intake_keys): the name and the SHA-256 of the key. The key itself is only in
// the zip. The zip must never go into this repository, which is public, and never to anybody who should not send data to the portal.
import { cpSync, existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createHash, randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";

const [, , out, name = "PMO Chrome"] = process.argv;
if (!out || !/\.zip$/.test(out)) { console.error("Say which zip to write."); process.exit(1); }
const here = new URL("./extension/", import.meta.url).pathname, to = resolve(out), repo = resolve(here, "../../..");
if (to.startsWith(repo + "/")) { console.error("Not into the repository: it is public."); process.exit(1); }
if (existsSync(join(here, "portal.json"))) { console.error("extension/portal.json must not be there."); process.exit(1); }
const tmp = mkdtempSync(join(tmpdir(), "pmo-sync-")), folder = join(tmp, "PMO Sync"), key = randomBytes(36).toString("base64url");
try {
  cpSync(here, folder, { recursive: true });
  writeFileSync(join(folder, "portal.json"), JSON.stringify({ about: "The key of this copy for the PMO Portal. It only lets data in. Do not pass this folder on.", key }, null, 1) + "\n");
  rmSync(to, { force: true });
  execFileSync("zip", ["-q", "-r", "-X", to, "PMO Sync"], { cwd: tmp });
} finally { rmSync(tmp, { recursive: true, force: true }); }
console.log(JSON.stringify({ name, sha256: createHash("sha256").update(key).digest("hex"), made: new Date().toISOString().slice(0, 10) }));
