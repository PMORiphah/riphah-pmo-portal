// Adds names to scan/denylist.json without needing the private list it was first made from:
//   node portfolio-demo/scan/add-denylist.mjs /path/outside/the/repo/more-private.json
// Same private format as make-denylist.mjs ({ "ci": [...], "cs": [...] }); only fingerprints are written.
import { readFileSync, writeFileSync } from "node:fs";
import { norm, fp } from "./scan.mjs";

const file = new URL("./denylist.json", import.meta.url);
const d = JSON.parse(readFileSync(file, "utf8")), src = JSON.parse(readFileSync(process.argv[2], "utf8"));
const ci = new Set(d.ci), firsts = new Set(d.firsts), cs = new Set(d.cs); const before = ci.size;
let maxN = d.maxN, skipped = 0;
for (const raw of src.ci || []) {
  const s = norm(raw); if (s.replace(/ /g, "").length < 4) { skipped++; continue; }
  const words = s.split(" "); ci.add(fp(s)); firsts.add(fp(words[0])); maxN = Math.max(maxN, words.length);
}
for (const s of src.cs || []) cs.add(fp(String(s).toUpperCase()));
writeFileSync(file, JSON.stringify({ ...d, built: new Date().toISOString().slice(0, 10), maxN: Math.min(maxN, 12), ci: [...ci].sort(), firsts: [...firsts].sort(), cs: [...cs].sort() }));
console.log(`denylist.json: ${before} -> ${ci.size} phrases, ${cs.size} unit codes, ${skipped} too short skipped`);
