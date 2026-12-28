// The portal's pages and PMO Sync (src/pmoSync.js): "Check now" with and without the extension in this browser, and pages that follow a
// new reading by themselves. A stand-in answers for the extension's portal.js; the minute between two looks is shortened to a second.
//   node scripts/check/sync.cjs <builtPreviewDir> /riphah-pmo-portal/preview/ [folder for pictures]
const assert = require("node:assert/strict"), K = require("./kit.cjs");
const [dir, base = "/riphah-pmo-portal/preview/", out] = process.argv.slice(2);
const quick = () => { const every = window.setInterval; window.setInterval = (f, ms, ...a) => every(f, ms === 60_000 ? 1000 : ms, ...a); };
// What portal.js would answer. window.__ext = null: this browser has no extension.
const stand = () => { window.__asked = []; window.addEventListener("message", (e) => { const m = e.data, x = window.__ext; if (m?.pmoSync !== "ask" || !x) return; window.__asked.push(`${m.action} ${m.site}`);
  if (m.action === "sync") { x.left = 1; x.start?.(); } const running = x.left-- > 0 ? [m.site] : []; window.postMessage({ pmoSync: "answer", id: m.id, linked: x.linked !== false, running, [m.site]: x.end }, location.origin); }); };
(async () => {
  const open = (o) => K.open({ dir, base, init: `(${quick})();(${stand})();`, ...o });
  const review = async (o) => { const p = await open(o); await K.nav(p, "review"); return p; }, head = (p) => p.locator("[data-rev-hero]").innerText(), press = async (p) => { await p.getByRole("button", { name: "Check now" }).click(); await p.waitForFunction(() => ![...document.querySelectorAll("button")].some((b) => /Check now/.test(b.innerText) && b.disabled)); await K.settle(p, 200); return p.evaluate(() => document.body.innerText); };
  const now = Date.now(), run = (ago, more) => (s) => { s.tables.epdd_sync_runs = [{ id: 9, started_at: new Date(now - ago * 60_000).toISOString(), finished_at: new Date(now - ago * 60_000).toISOString(), ok: true, error: null, ...more }]; };
  const jobs = [
    async () => { const p = await review({ edit: run(12) }); assert.match(await head(p), /E-PDD read 1\d min ago/); const t = await press(p); assert.match(t, /read every 30 minutes by PMO Sync in the PMO's own Chrome, and this browser does not have it/); assert.equal((await p.evaluate(() => __writes.filter((w) => /epdd-sync/.test(w.path)).length)), 1); if (out) await p.screenshot({ path: `${out}/review-without.png` }); return [p, "Check now without the extension says where E-PDD is read"]; },
    async () => { const p = await review({ edit: run(300) }); assert.match(await head(p), /E-PDD read 5 h ago/);
      await p.evaluate(() => { window.__ext = { end: { state: "ok", message: "" }, start: () => { const t = window.__store.epdd_pdds; t.push({ ...t[0], id: 99999, pdd_number: "PDD-2027-999", queue: "manage", seen_at: null, is_history: false }); window.__refresh(); } }; });
      assert.match(await press(p), /1 new PDD found\./); assert.deepEqual((await p.evaluate(() => __asked)).slice(0, 2), ["sync epdd", "status epdd"]);
      await p.evaluate(() => { window.__ext = { end: { state: "ok", message: "" } }; }); assert.match(await press(p), /Up to date\. No new PDDs\./);
      await p.evaluate(() => { window.__ext = { end: { state: "signin", message: "" } }; }); assert.match(await press(p), /You are signed out of E-PDD\. Sign in to it/); if (out) await p.screenshot({ path: `${out}/review-with.png` });
      await p.evaluate(() => { const at = new Date().toISOString(); __store.epdd_sync_runs.unshift({ id: 10, started_at: at, finished_at: at, ok: true, error: null }); __refresh(); }); await p.waitForFunction(() => !/You are signed out of E-PDD/.test(document.body.innerText) && /E-PDD read just now/.test(document.body.innerText), null, { timeout: 8000 });     // read again: the message goes
     
      await p.evaluate(() => { window.__ext = { end: { state: "error", message: "E-PDD did not answer. It is tried again by itself." } }; }); assert.match(await press(p), /E-PDD did not answer\. It is tried again/); return [p, "Check now with the extension reads E-PDD and says what came"]; },
    async () => { const p = await review({ edit: run(5, { ok: false, error: "Sample reason" }) }); assert.match(await head(p), /E-PDD could not be read 5 min ago/); return [p, "a reading that was refused is said"]; },
    async () => { // The printed PDD holds what people typed into E-PDD; it opens in a window of the portal, and nothing in it may run.
      const trap = "window.ran=1;try{window.saw=localStorage.length}catch{}", page = `<html><body onload="${trap}"><svg onload="${trap}"></svg><h1>PROJECT DESCRIPTION DOCUMENT</h1><p>Sample words</p><img src=x onerror="${trap}"><script>${trap}</script><iframe srcdoc="<script>top.ran=1</script>"></iframe></body></html>`;
      const p = await open({ query: "?review=77001", edit: (s) => { const t = s.tables; t.epdd_pdds.push({ ...t.epdd_pdds[0], id: 77001, queue: "manage", removed_at: null }); t.epdd_files.push({ ...t.epdd_files[0], id: 77002, pdd_id: 77001, category: "charter_html", status: "stored", title: "PDD print page", file_name: "77001.html", storage_path: "77001/charter_html/77002_77001.html" }); } });
      await p.context().route((u) => /77002_77001\.html/.test(u.href), (r) => r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", headers: { "Access-Control-Allow-Origin": "*" }, body: page }));
      const [w] = await Promise.all([p.waitForEvent("popup"), p.getByRole("button", { name: /Print charter/ }).first().click()]); await w.waitForFunction(() => /Sample words/.test(document.body?.innerText || "")); await w.waitForTimeout(400);
      assert.deepEqual(await w.evaluate(() => [window.ran ?? null, window.saw ?? null, window.opener]), [null, null, null]); await w.close(); return [p, "the printed PDD opens, and nothing in it runs", true]; },
    async () => { const p = await open(); await K.nav(p, "sap"); const n = () => p.evaluate(() => __calls.filter((c) => /sap_projects/.test(JSON.stringify(c))).length); const a = await n(); await p.waitForTimeout(2500); assert.equal(await n(), a, "nothing new: nothing is loaded");
      await p.evaluate(() => { __store.sap_syncs.sort((a, b) => (a.captured_at < b.captured_at ? 1 : -1)); __store.sap_syncs[0].last_same_at = new Date().toISOString(); __refresh(); }); await p.waitForTimeout(2600); assert(await n() > a, "a new reading is loaded by itself"); const b = await n(); await p.waitForTimeout(2500); assert.equal(await n(), b); return [p, "SAP Check follows a new reading"]; },
    async () => { const p = await open(); await K.nav(p, "allprojects"); const n = () => p.evaluate(() => __calls.filter((c) => /sap_projects/.test(JSON.stringify(c))).length); const a = await n(); await p.waitForTimeout(2500); assert.equal(await n(), a);
      await p.evaluate(() => { __store.sap_syncs.sort((a, b) => (a.captured_at < b.captured_at ? 1 : -1)); __store.sap_syncs[0].last_same_at = new Date().toISOString(); __refresh(); }); await p.waitForTimeout(2600); assert(await n() > a); return [p, "All Projects follows a new reading"]; },
  ];
  await K.serve(dir, base); const first = await jobs[0]();      // the first one starts the browser
  const rest = await Promise.all(jobs.slice(1).map((j) => j())); let bad = 0;
  for (const [p, name, traps] of [first, ...rest]) { const r = await K.report(p), wrong = [...(traps ? [] : [...r.console, ...r.outside]), ...r.errors, ...r.unanswered]; if (wrong.length) { bad++; console.log("NOT FINE", name, wrong.slice(0, 5)); } else console.log("fine:", name); }
  await K.close(); console.log(bad ? "FAIL" : "PASS"); process.exit(bad ? 1 : 0);
})().catch(async (e) => { console.error(e); await K.close(); process.exit(1); });
