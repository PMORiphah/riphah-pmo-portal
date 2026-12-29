// Presses every action of the portal in the browser, in the three roles, and checks what follows: the screen, the data
// behind it, the line in the Activity Log, that it is still there after a reload and gone after "Reset demo".
//   tests/slot.sh node tests/today.mjs [--file dist/index.html] [--only projects,pcr] [--shots <folder>] [--quiet]
import { readdirSync } from "node:fs"; import { kit } from "./today/kit.mjs";
const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i < 0 ? d : (process.argv[i + 1] === undefined || process.argv[i + 1].startsWith("--") ? true : process.argv[i + 1]); };
const HERE = new URL("./", import.meta.url).pathname;
const file = arg("file", process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : HERE + "../dist/index.html");
const only = typeof arg("only") === "string" ? arg("only").split(",") : null;
const K = await kit({ file, shots: typeof arg("shots") === "string" ? arg("shots") : null, verbose: !arg("quiet") });
const files = readdirSync(HERE + "today").filter((f) => f.endsWith(".mjs") && f !== "kit.mjs").sort();
for (const f of files) {
  const { groups } = await import("./today/" + f);
  for (const [name, run] of Object.entries(groups)) {
    if (only && !only.includes(name) && !only.includes(f.replace(/\.mjs$/, ""))) continue;
    const t = Date.now(); console.log(`\n── ${name}`);
    try { await run(K); } catch (e) { K.last()?.shot(`stopped-${name}`).catch(() => {}); K.sum.fail++; K.sum.failed.push(`${name}: ${String(e.message || e).split("\n")[0]}`); console.log(`FAIL ${name} stopped: ${String(e.stack || e).split("\n").slice(0, 6).join("\n     ")}`); }
    console.log(`   ${((Date.now() - t) / 1000).toFixed(1)} s`);
  }
}
await K.end();
if (K.sum.failed.length) console.log("\nWhat failed:\n  " + K.sum.failed.join("\n  "));
console.log(`\n${K.sum.pass} pass, ${K.sum.fail} fail`);
process.exit(K.sum.fail ? 1 : 0);
