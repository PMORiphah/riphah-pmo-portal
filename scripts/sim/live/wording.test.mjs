// PMO Simulation: what is said and lit in front of senior management (PMO, 30 Dec 2026). PUBLIC, no data.
//
//   node scripts/sim/live/wording.test.mjs
//
// The Simulation shows what the PMO does. No sentence, also none of those that only come up on some days, speaks of what is late, missing, undecided
// or behind, none names a weakest site, and no light or click goes to such a place of a page. The daily briefing stays closed and its text stays in the portal.
import assert from "node:assert/strict";
import fs from "node:fs";
import { LINES } from "../../../src/sim/live/lines.js";
import { SLOTS } from "../../../src/sim/live/build.js";
import { PACKS } from "../../../src/sim/packs/index.js";

let checks = 0; const ok = (c, m) => { assert.ok(c, m); checks++; };
const GAP = /\bow(?:e|es|ing)\b|overdue|\blate(?:r|ness)?\b|\bdelay|without (?:a )?(?:progress|manager)|\b(?:smallest|lowest|weakest|worst|least)\b|to settle|\bwait|needs? |attention|\bflag|outstanding|\bbehind\b(?! it)|missing|\bcritical\b|\byet\b|\bnot\b|\bnone\b|\bonly\b|\bbut\b|\bred\b|over budget|slipp|moved to \{|undecided|pending/i;
// Good news in negative words, and what is said of a page that is still empty (nothing of this can come up once the portal is in use).
const FINE = ["none of them critical", "and it is not critical", "None is recorded yet", "No risk is recorded yet", "no plan is loaded yet", "none is filed yet", "none has begun yet",
  "no photo is uploaded yet", "none of it released yet", "None of the budget is released yet", "no payment entered yet", "is yet to be drafted"];
const plain = (t) => FINE.reduce((s, f) => s.split(f).join(""), String(t));

for (const L of LINES) for (const [where, t] of [["short", L.short], ["bare", L.bare], ...[...L.main, ...(L.fallbacks || []).filter((f) => f !== "short")].flatMap((e) => [[e.name, e.caption], [`${e.name}, short`, e.short]])])
  if (t) ok(!GAP.test(plain(t)), `${L.id} (${where}) speaks of an open point: "${t}"`);

// A line whose bare text is its short one: no form of the short text names a figure, or the film would not start on the day that form comes up.
const packed = PACKS.flatMap((p) => (p.lines || []).map((l) => ({ bare: "short", fallbacks: [], ...l })));
for (const L of [...LINES, ...packed]) if (L.bare === "short") for (const e of L.main) ok(!/\{/.test(e.short ?? L.short ?? "{"), `${L.id} (${e.name}): its short text names a figure and cannot be the bare one`);

// The words a figure brings along: the texts in the slots' own code.
const words = (f) => [...String(f).matchAll(/"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)].map((m) => (m[1] ?? m[2]).replace(/\$\{[^}]*\}/g, "…")).filter((t) => /[a-z]{2} |^[a-z]+$/i.test(t));
for (const [name, f] of Object.entries(SLOTS)) for (const t of words(f)) ok(!GAP.test(plain(t)), `{${name}} speaks of an open point: "${t}"`);
for (const p of PACKS) for (const [name, f] of Object.entries(p.slots || {})) for (const t of words(f)) ok(!GAP.test(plain(t)), `{${name}} of scene ${p.scene} speaks of an open point: "${t}"`);

// Lights, close pictures and clicks: none of these places is named by a scene.
const NEVER = ["pdd_not_submitted", "no-progress", "report-attention", "rev-waiting", "sap-count", "data-sap-diff", "data-sap-over", "data-ai-briefing-toggle", "data-ai-briefing-item", 'data-ai-kind="risk"', 'data-ai-kpi="open"', 'data-filter="delayed"'];
const src = (f) => fs.readFileSync(new URL(`../../../src/sim/${f}`, import.meta.url), "utf8").split("export const HOOKS")[0];
for (const f of ["scenes.js", "live/lines.js", ...fs.readdirSync(new URL("../../../src/sim/packs/", import.meta.url)).map((n) => `packs/${n}`)]) for (const n of NEVER) if (n !== "pdd_not_submitted" || f !== "packs/log.js") ok(!src(f).includes(n), `${f} goes to ${n}`);   // the log only knows the stage's name

// The briefing: whatever it says, only its day and hour leave the portal.
const ai = PACKS.find((p) => p.key === "ai"), day = { day: "2031-03-10", scope: "pmo", created_at: "2031-03-10T04:05:00Z", content: { headline: "Four projects run behind", as_of: "2031-03-10T04:05:00Z", items: [{ text: "One is late", tone: "bad" }] } };
assert.deepEqual(ai.tables.ai_daily.clean(day).content, { as_of: "2031-03-10T04:05:00Z" }); checks++;

console.log(`wording.test: PASS ${checks} checks`);
