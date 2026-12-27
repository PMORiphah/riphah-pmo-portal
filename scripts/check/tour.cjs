// Walks the computer's tour as a person would and says what is wrong with it:
//   node scripts/check/tour.cjs <builtPreviewDir> /riphah-pmo-portal/preview/ <look> <outDir> [--role=guest|project_manager] [--width=1440]
//     [--height=900] [--hold=3600] [--only=budget,duel] [--calm] [--invite] [--bare] [--sap]
// One picture a step (after `hold` ms, when the assistant has shown its thing), where the light and the card stand, whether the card
// stands on the light or off the window, windows left open behind, and how long the tour takes at 200 words a minute.
// --invite starts from the invitation, --calm is reduced motion, --bare leaves out the AI briefs, --sap gives the role All Projects. Exit code 1 = something to look at.
const K = require("./kit.cjs"), fs = require("node:fs"), path = require("node:path");
const args = process.argv.slice(2), [dir, base, look, out] = args.filter((a) => !a.startsWith("--"));
const o = Object.fromEntries(args.filter((a) => a.startsWith("--")).map((a) => { const [k, v] = a.slice(2).split("="); return [k, v ?? true]; }));
const role = o.role || "guest", width = +(o.width || 1440), height = +(o.height || 900), hold = +(o.hold || 3600), only = o.only ? String(o.only).split(",") : null;
const name = (n) => path.join(out, `${role === "guest" ? "g" : "m"}-${look}-${width}${o.tag ? `-${o.tag}` : ""}-${n}.png`), pad = (n) => String(n).padStart(2, "0");

const BRIEF = { confirmed: true, created_at: "2026-12-26T06:00:00Z", model: "sample", ms: 4200, situation: "Work on site is 38% done against 50% of the planned time. The simulators have arrived and the audio system is on order.",
  attention: [{ text: "The debriefing system is two weeks late", why: "It holds back the handover of two rooms" }], questions: ["When will the audio system arrive?"], sources: [] };

const state = () => { const q = (s) => document.querySelector(s), id = q("[data-tour-card]")?.dataset.step; return { id, here: !!id && q("[data-tour-light]")?.dataset.at === id, bye: !!q("[data-tour-bye]") }; };
const measure = () => {
  const q = (s) => document.querySelector(s), box = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }, hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  const light = box(q("[data-tour-light]")), card = box(q("[data-tour-card] .tc-box")), face = box(q("[data-tour-card] .tc-face"));
  const open = [...document.querySelectorAll('[role="dialog"], [role="listbox"]')].filter((d) => !d.closest("[data-tour-desk]") && d.getBoundingClientRect().width).map((d) => d.getAttribute("aria-label") || d.getAttribute("role"));
  return { light, card, side: q("[data-tour-card]").dataset.side, on: hit(light, card) || hit(light, face), off: card[0] < 0 || card[2] > innerWidth || card[3] > innerHeight || face[1] < 0, open, count: q(".tc-of").textContent, words: q("#pmo-tour-say").textContent.match(/\S+/g).length };
};

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const page = await K.open({ dir, base, look, role, width, height, calm: !!o.calm, wait: 1500, ...(o.sap && { rpc: { can_view_sap: true }, grant: ["sap_projects", "sap_syncs", "sap_changes", "sap_breakdowns"] }), edit: (s) => {
    s.tables.user_profiles.forEach((u) => Object.assign(u, { tutorial_offered_at: null, tutorial_completed_at: null, tutorial_dismissed_at: o.invite ? null : "2026-12-29T00:00:00Z" }));
    if (!o.bare) s.tables.project_briefs = s.tables.projects.map((p) => ({ ...BRIEF, id: p.id, project_id: p.id }));
  } });
  const shot = (n) => page.screenshot({ path: name(n) }), faults = [], seen = [];
  if (o.invite) { await page.waitForSelector("[data-tour-invite]"); await page.waitForTimeout(1500); await shot("00-invite"); await page.click("[data-tour-invite] .go"); }
  else await page.locator('[data-tour="take-tour"]').first().click();
  await page.waitForSelector("[data-tour-hello]"); await page.waitForTimeout(1500); if (!only) await shot("00-welcome");
  await page.click('[aria-label="Start the tour"]');
  for (;;) {
    const t0 = Date.now(); let s;
    for (;;) { s = await page.evaluate(state); if (s.bye || (s.here && s.id !== seen.at(-1)?.id)) break; if (Date.now() - t0 > 30000) throw Error(`The light never arrived: ${JSON.stringify(s)} after ${seen.at(-1)?.id}`); await page.waitForTimeout(50); }
    if (s.bye) break;
    const walk = Date.now() - t0, n = seen.length + 1;
    if (!only || only.includes(s.id)) { await page.waitForTimeout(hold); await shot(`${pad(n)}-${s.id}`); }
    const m = await page.evaluate(measure), own = { search: 2, look: 1, account: 1 }[s.id] || 0, bad = [m.on && "the card stands on the light", m.off && "the card is off the window", m.open.length > own && `left open: ${m.open}`].filter(Boolean);
    seen.push({ id: s.id, walk, ...m }); if (bad.length && (!only || only.includes(s.id))) faults.push(`${s.id}: ${bad.join(", ")}`);
    console.log(pad(n), s.id.padEnd(9), m.count, `walk ${walk}`, `light ${m.light}`, `card ${m.card} ${m.side}`, bad.length ? `*** ${bad.join(", ")}` : "");
    if (only && only.every((x) => seen.some((v) => v.id === x))) break;
    await page.click("[data-tour-card] .go");
  }
  if (!only) {
    await page.waitForTimeout(1500); await shot("99-goodbye"); await page.click('[aria-label="Close the tour"]'); await page.waitForTimeout(900); await shot("99-after");
    const left = await page.evaluate(() => [...document.querySelectorAll('[data-tour-desk], [role="dialog"], body.pmo-touring')].map((n) => n.className || n.tagName)); if (left.length) faults.push(`after the tour: ${left}`);
    const words = seen.reduce((s, x) => s + x.words, 0), walk = seen.reduce((s, x) => s + x.walk, 0) / 1000; console.log(`${seen.length} steps, ${words} words: ${Math.round(words / 200 * 60)} s of reading and ${Math.round(walk)} s of walking on this machine`);
  }
  const r = await K.report(page); await K.close();
  if (faults.length) console.log("LOOK AT:", faults.join("; "));
  process.exit(faults.length || r.console.length || r.errors.length || r.outside.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
