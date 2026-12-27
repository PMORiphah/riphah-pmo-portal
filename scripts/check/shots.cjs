// node scripts/check/shots.cjs <builtDir> <basePath> <look> <outDir> <set…> [--role=pmo|guest|project_manager|HEAD] [--width=1440] [--grant=sap_projects,…] [--project=IT.263010-09]
// sets: dash (tabs of the dashboard) · pages (every menu page) · project (every tab) · phone (390 px) · windows
const fs = require("node:fs"), path = require("node:path"), K = require("./kit.cjs");
const args = process.argv.slice(2), flag = (n, d) => (args.find((a) => a.startsWith(`--${n}=`)) || `--${n}=${d}`).split("=")[1], [dir, base, look, out, ...sets] = args.filter((a) => !a.startsWith("--"));
if (!sets.length) { console.log(fs.readFileSync(__filename, "utf8").split("\n").slice(0, 2).join("\n")); process.exit(2); }
const code = flag("project", ""), role = flag("role", "pmo"), width = Number(flag("width", 1440)), grant = flag("grant", "").split(",").filter(Boolean);
fs.mkdirSync(out, { recursive: true });
let bad = 0;
const target = (page) => { if (!code) return undefined; const p = page.kitStore.tables.projects.find((x) => x.code === code); if (!p) throw Error("No sample project " + code); return p.id; };
const uniq = (a) => [...a.reduce((m, x) => m.set(x, (m.get(x) || 0) + 1), new Map())].map(([x, n]) => (n > 1 ? `${x}  (x${n})` : x));

async function run(set) {
  const phone = set === "phone", page = await K.open({ dir, base, look, role, width: phone ? 390 : width, height: set === "dash" ? 1000 : undefined, phone, grant });
  const shot = async (name) => { await page.screenshot({ path: path.join(out, `${set}-${name}.png`) }); const w = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth, (document.querySelector("main") || document.body).innerText.replace(/\s+/g, " ")]);
    const err = w[2].match(/Something went wrong[^.]*|couldn.t (be )?load[^.]*|could not (be )?load[^.]*|Not in the check kit/i); if (err) bad++;
    console.log(`  ${name}${phone || w[0] > w[1] ? `  scrollWidth ${w[0]}/${w[1]}` : ""}  ${w[2].length} characters${err ? `  ! ${err[0]}` : ""}`); };
  const step = async (name, f) => { try { await f(); await shot(name); } catch (e) { bad++; console.log(`  ! ${name}: ${String(e.message).split("\n")[0]}`); } };
  console.log(`\n${set} · ${look} · ${role}`);
  if (set === "dash") { await shot("top"); for (const id of await page.locator("[data-tab]").evaluateAll((e) => e.map((x) => x.dataset.tab))) await step(id, async () => { await page.locator(`[data-tab="${id}"]`).first().click(); await K.settle(page, 1800); await page.locator(`[data-tab="${id}"]`).first().evaluate((e) => { const s = e.closest(".pmo-scroll") || document.scrollingElement; s.scrollTop = Math.max(0, e.getBoundingClientRect().top + s.scrollTop - 90); }); await page.waitForTimeout(1500); }); }
  else if (set === "pages") for (const id of await K.pages(page)) await step(id, () => K.nav(page, id));
  else if (set === "project") { await K.openProject(page, target(page)); const ids = await page.locator("[data-tab]").evaluateAll((e) => e.map((x) => x.dataset.tab)); for (const id of ids) await step(id, async () => { await page.locator(`[data-tab="${id}"]`).first().click({ timeout: 5000 }); await K.settle(page, 1200); }); }
  else if (phone) { await shot("home"); await step("more", () => K.sheet(page)); await K.dismiss(page); await step("projects", () => K.nav(page, "proj")); await step("project", () => K.openProject(page, target(page))); }
  else if (set === "windows") {
    await step("theme", async () => { await page.locator('[data-tour="theme-chooser"]').first().click(); await page.waitForTimeout(1400); }); await K.dismiss(page);
    await step("assistant", async () => { await page.locator('[data-tour="assistant"], [data-ask-launcher], button[aria-label*="assistant" i]').last().click(); await page.waitForTimeout(1200); await page.getByPlaceholder(/ask/i).last().fill("Where do we stand overall?"); await page.keyboard.press("Enter"); await page.waitForTimeout(1500); }); await K.dismiss(page);
    await K.nav(page, "proj");
    await step("quick-update", async () => { const r = page.locator("[data-project-id]").first(); await r.hover(); await r.locator('[title="Quick update"]').click(); await page.waitForTimeout(1200); }); await K.dismiss(page);
    await step("edit-project", async () => { const r = page.locator("[data-project-id]").first(); await r.hover(); await r.locator('[title="Edit project"]').click(); await page.waitForTimeout(1800); }); }
  else throw Error("Unknown set: " + set);
  const r = await K.report(page); await page.context().close();
  for (const [k, v] of [["console errors", r.console], ["page errors", r.errors], ["blocked outside addresses", r.outside], ["unanswered requests", r.unanswered]]) if (v.length) { bad++; console.log(`  ${k}:`); uniq(v).forEach((x) => console.log("    " + x)); } else console.log(`  ${k}: none`);
  if (r.writes.length) console.log(`  writes: ${uniq(r.writes.map((w) => `${w.method} ${w.path.slice(0, 90)}`)).join(" · ")}`);
}
(async () => { try { for (const s of sets) await run(s); } finally { await K.close(); } console.log(bad ? `\n${bad} thing(s) to look at` : "\nAll clean"); process.exit(bad ? 1 : 0); })().catch((e) => { console.error(e); process.exit(1); });
