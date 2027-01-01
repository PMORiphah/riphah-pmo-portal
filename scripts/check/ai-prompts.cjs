// What the assistant's server sends to the AI: no e-mail address, phone number or identity number may be in it.
//   node scripts/check/ai-prompts.cjs            (about 10 s; offline, invented data; exit code 1 = something got through)
// Runs the real function (supabase/functions/ai) inside the check kit's page, with contact details planted in every kind of record,
// and a recorder in place of the AI's library. A new source of text belongs into SPOTS, a new action into tasks().
const K = require("./kit.cjs"), fs = require("node:fs"), path = require("node:path"), ROOT = path.join(__dirname, "../..");
const FORMS = ["0300 123 4567", "(051) 1234567", "a.person@example.org", "35202 1234567 1", "+92 (0)300 1234567", "111-747-424", "0092-51-1234567", "first.last+x@mail.example.com.pk", "0300-1234567", "35202-1234567-1", "042-35123456", "+44 20 7946 0958"];
const KEEP = ["PO 1300003270 line 10", "PKR 727,200,000", "2026-12-30", "PDD-2027-116"], HIDDEN = ["0300 999 8888", "hidden@example.org", "0301 2345678"];   // KEEP must stay; HIDDEN stands in fields that never go out
const SPOTS = { comments: ["body"], project_risks: ["title", "mitigation_plan"], project_risks_scored: ["title", "mitigation_plan"], lessons_learned: ["what_happened", "recommendation"], document_readings: ["summary", "title"], media_readings: ["caption", "visible_work"],
  project_payments: ["particulars", "payee"], past_projects: ["notes", "reason_open"], past_project_updates: ["body", "justification"], activity_log: ["summary"], inventory_items: ["description", "supplier_name"], project_briefs: ["situation"], projects: ["notes"],
  project_pcrs: ["change_name", "justification"], project_attachments: ["file_name"] };

function plant({ tables: T }) {
  let i = 0; const form = () => FORMS[i++ % FORMS.length], recent = new Date(Date.now() - 5 * 3600e3).toISOString();
  if (!T.lessons_learned?.length) T.lessons_learned = structuredClone(T.lessons_learned_full);
  for (const [t, cols] of Object.entries(SPOTS)) for (const r of T[t] || []) for (const c of cols) r[c] = `${r[c] ?? ""} Contact ${form()} (${KEEP[i % KEEP.length]})`;
  for (const d of T.document_readings) d.facts = [...(d.facts || []), { label: "Contact", value: form(), page: 1 }];
  for (const d of T.epdd_pdds) d.pdd = { ...d.pdd, contact_note: `Ring ${form()}`, phone: HIDDEN[0], initiated_by_email: HIDDEN[1], team: [{ name: "Sample", mobile: HIDDEN[2], remark: `or ${form()}` }] };
  for (const x of T.ai_suggestions) x.body = { ...x.body, contact: `see ${form()}` };
  T.epdd_file_readings = T.epdd_pdds.slice(0, 5).map((d, k) => ({ id: "f" + k, pdd_id: d.id, category: "quotation", doc_type: "Quotation", title: "Quotation", summary: `Vendor ${form()}`, facts: [{ label: "Tel", value: form(), page: 1 }], confirmed: false, status: "read" }));
  for (const t of ["comments", "activity_log", "past_project_updates"]) T[t].slice(-12).forEach((r) => (r.created_at = recent));
}
function tasks({ meta, tables: T }, role) {
  const id = meta.storyId, past = T.past_projects.find((p) => T.past_project_updates.some((u) => u.past_project_id === p.id)).id, note = `ring ${FORMS[0]} or ${FORMS[2]}`;
  const history = [{ role: "user", text: `My number is ${FORMS[0]}, mail ${FORMS[2]}` }, { role: "assistant", text: `Noted. The office is ${FORMS[1]}.` }], ask = (question, h) => ({ action: "ask", question, history: h });
  return [ask(`What is the latest on ${T.projects.find((p) => p.id === id).name}? Please ${note}`, history), ...["Which risks are open?", "How are we doing, anything urgent?", "Which past projects are still open and why?", "What changed this week?", "Which purchase orders and suppliers do we have in SAP?",
    "What lessons did we learn?", `What does ${T.epdd_pdds[0].pdd_number} say?`, "Summarise the recent site photos", "What do the quotation documents say about the scope?"].map((q) => ask(q)),
    { action: "catchup", project_id: id, since: "2026-11-01T00:00:00Z" }, { action: "catchup", past_project_id: past, since: "2026-01-01T00:00:00Z" }, { action: "search", q: `sample quotation campus ${FORMS[0]}` },
    ...(role !== "pmo" ? [] : [{ action: "briefing", refresh: true }, { action: "brief", project_id: id }, { action: "brief", past_project_id: past }, ...["ask_update", "reply", "lesson", "risk", "monthly_summary"].map((kind) => ({ action: "draft", kind, project_id: id, context: `Tell them to ${note}` }))])];
}
// Runs in the page: Deno, the keys, and an AI that keeps what it is sent and answers in the shape that was asked for.
function standIn(supa) {
  const env = { SUPABASE_URL: supa, SUPABASE_SERVICE_ROLE_KEY: "service", SUPABASE_ANON_KEY: "anon", ANTHROPIC_API_KEY: "sample" }; window.__sent = [];
  window.Deno = { env: { get: (k) => env[k] }, serve: (h) => { window.__ai = h; } };
  const fill = (s) => (s.enum ? s.enum[0] : s.type === "object" ? Object.fromEntries(Object.entries(s.properties).map(([k, v]) => [k, /^(ref|project_ref)$/.test(k) ? "P1" : k === "at" ? new Date().toISOString() : fill(v)])) : s.type === "array" ? [fill(s.items)] : s.type === "integer" ? 1 : "Sample answer");
  window.__model = async (q) => { window.__sent.push(q.system + "\n" + q.messages[0].content); return { stop_reason: "end_turn", model: "stand-in", usage: {}, content: [{ type: "text", text: JSON.stringify(fill(q.output_config.format.schema)) }] }; };
}
(async () => {
  const { build } = require(path.join(ROOT, "node_modules/esbuild")), stub = (p) => (/anthropic/.test(p) ? "export default class { messages = { create: (q) => globalThis.__model(q) } }" : /^node:buffer/.test(p) ? "export const Buffer = { from: () => '' };" : "export const strFromU8 = () => '', unzipSync = () => ({});");
  const code = (await build({ entryPoints: [path.join(ROOT, "supabase/functions/ai/index.ts")], bundle: true, write: false, format: "iife", target: "es2022", logLevel: "error", plugins: [{ name: "stand-ins", setup(b) {
    b.onResolve({ filter: /^(npm|node):/ }, (a) => ({ path: a.path, namespace: "npm" })); b.onLoad({ filter: /.*/, namespace: "npm" }, (a) => ({ contents: stub(a.path) })); } }] })).outputFiles[0].text;
  const supa = /https:\/\/[a-z]{20}\.supabase\.co/.exec(fs.readFileSync(path.join(ROOT, "src/App.jsx"), "utf8"))[0]; let bad = 0; await K.store();
  await Promise.all(["pmo", "guest", "project_manager"].map(async (role) => {
    const page = await K.open({ dir: ROOT, base: "/riphah-pmo-portal/", role, edit: plant, calm: true, wait: 200, rpc: { assistant_rows: [], get_gemini_keys: [] } }), say = [];
    await page.evaluate(standIn, supa); await page.addScriptTag({ content: code }); let sent = 0, removed = 0; const kept = new Set();
    for (const body of tasks(page.kitStore, role)) {
      const { reply, texts } = await page.evaluate(async (body) => { const n = window.__sent.length, r = await window.__ai(new Request("https://function.example/ai", { method: "POST", headers: { authorization: "Bearer sample", "content-type": "application/json" }, body: JSON.stringify(body) })); return { reply: await r.json(), texts: window.__sent.slice(n) }; }, body);
      const all = texts.join("\n"), through = [...FORMS, ...HIDDEN].filter((f) => all.includes(f)), name = [body.action, body.kind, body.question?.slice(0, 40)].filter(Boolean).join(": ");
      sent += texts.length; removed += all.split("[removed]").length - 1; KEEP.forEach((k) => all.includes(k) && kept.add(k));
      if (through.length) { bad++; say.push(`  GOT THROUGH in "${name}": ${through.join(", ")}`); }
      if (!reply.ok && !/not found/.test(reply.error)) { bad++; say.push(`  NO ANSWER to "${name}": ${reply.error} ${reply.detail || ""}`); }
    }
    if (kept.size < KEEP.length || !removed) { bad++; say.push(`  TOO MUCH OR NOTHING REMOVED: kept ${[...kept].join(", ") || "nothing"}; removed ${removed}`); }
    console.log([`${role}: ${sent} texts for the AI, ${removed} contact details taken out`, ...say].join("\n")); }));
  await K.close(); console.log(bad ? `${bad} to look at` : "ai-prompts: ok"); process.exit(bad ? 1 : 0);
})().catch(async (e) => { console.error(String(e.stack || e).slice(0, 1500)); await K.close(); process.exit(1); });
