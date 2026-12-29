// One search over everything a person may see: projects, earlier years, SAP, documents, photos, items, posts, risks, tasks, orders,
// proposals. Used by the search window (Ctrl K) and by the assistant when a question names something that is no project.
import { STOP_WORDS, clip, money, quoted, sameWord, upperFirst, when, wordsOf } from "./say.js";
import { fileKind, photoDay } from "./facts.js";
import { fileTitle } from "./view.js";

const hit = (word, x) => sameWord(word, x) || (word.length >= 3 && x.startsWith(word)) || (word.length > 4 && x.length > 4 && x.startsWith(word.slice(0, Math.max(4, word.length - 2))));
/** The words of a search that carry it; all of them when every word is a small one. */
export const searchWords = (text) => { const all = wordsOf(text).slice(0, 8), some = all.filter((w) => !STOP_WORDS.has(w)); return some.length ? some : all; };

/**
 * Every record that carries the words, best first: [{ type, id, title, text, why, day, row, project_id?, past_project_id?, attachment_id?, score }].
 * `types` limits the search; `all` asks for every word.
 */
export function find(v, words, { types, all = false } = {}) {
  if (!words.length) return [];
  const out = [], want = (t) => !types || types.includes(t), joined = words.join(" ");
  // [text, weight] pairs: a word in the title counts more than one deep in a text.
  const look = (type, row, parts, rest) => {
    let score = 0, found = 0, where = "";
    for (const w of words) {
      let best = 0;
      for (const [text, weight, name] of parts) { if (!text) continue; const xs = wordsOf(text); const s = xs.some((x) => x === w) ? weight : xs.some((x) => hit(w, x)) ? weight * 0.8 : 0; if (s > best) { best = s; if (weight < 3) where = name || where; } }
      if (best) found++; score += best;
    }
    if (!found || (all && found < words.length) || (words.length > 2 && found < words.length / 2)) return;
    const title = String(parts[0][0] || "").toLowerCase();
    if (words.length > 1 && wordsOf(title).join(" ").includes(joined)) score += 3;
    if (wordsOf(title).join(" ") === joined) score += 4;
    out.push({ type, id: row.id, row, score: score * (found / words.length), found, where, ...rest });
  };
  const nameOf = (id) => v.project(id)?.name || "";
  if (want("project")) for (const p of v.projects) look("project", p, [[p.name, 4], [p.code, 4], [p.campus, 1.5, "site"], [v.managers(p.id).join(" "), 2, "project manager"], [p.notes, 1, "note"]], { title: p.name, project_id: p.id, text: [p.campus, v.approved(p) ? `${Math.round(p.pct_complete || 0)}% complete` : "", money(p.df_recommended_amount)].filter(Boolean).join(" · ") });
  if (want("past_project")) for (const p of v.past) look("past_project", p, [[p.name, 4], [p.code, 4], [p.campus, 1.5, "site"], [p.pm_name, 2, "project manager"], [p.notes, 1, "note"]], { title: p.name, past_project_id: p.id, text: [p.fiscal_year, p.campus, p.status === "closed" ? "closed" : "still open"].filter(Boolean).join(" · ") });
  for (const a of v.rows("project_attachments")) {
    const photo = /^(image|video)\//.test(a.mime_type || "") || /\.(jpe?g|png|webp|heic|mp4|mov)$/i.test(a.file_name || "");
    if (!v.project(a.project_id)) continue;
    if (photo && want("photo")) { const c = v.caption(a.id); look("photo", a, [[c?.caption || fileTitle(a.file_name), 3], [(c?.tags || []).join(" "), 2, "what it shows"], [c?.visible_work, 1.5, "what it shows"], [nameOf(a.project_id), 1.5, "project"]], { title: c?.caption || upperFirst(fileTitle(a.file_name)), text: `${nameOf(a.project_id)}, ${when(photoDay(a))}`, project_id: a.project_id, attachment_id: a.id, day: photoDay(a) }); }
    if (!photo && want("document")) { const r = v.reading(a.id), fact = (r?.facts || []).find((f) => words.some((w) => wordsOf(`${f.label} ${f.value}`).some((x) => hit(w, x)))); look("document", a, [[r?.title || fileTitle(a.file_name), 3], [a.file_name, 2.5], [r?.summary, 1.5, "text"], [(r?.facts || []).map((f) => `${f.label} ${f.value}`).join(" "), 1.5, "text"], [nameOf(a.project_id), 1.2, "project"]], { title: r?.title || fileTitle(a.file_name), text: fact ? `${fact.label}: ${quoted(fact.value)}${fact.page ? ` (page ${fact.page})` : ""}` : r?.summary ? clip(quoted(r.summary), 150) : `${fileKind(a.file_name)} of ${nameOf(a.project_id)}`, project_id: a.project_id, attachment_id: a.id, page: fact?.page, day: String(a.uploaded_at || "").slice(0, 10) }); }
  }
  if (want("item")) for (const p of v.projects) for (const d of v.items(p.id)) look("item", d, [[d.revised_title || d.title, 3], [d.note, 1.5, "note"]], { title: d.revised_title || d.title, text: `${p.name}: ${v.arrived(d) ? `arrived${d.status_date ? ` on ${when(d.status_date)}` : ""}` : "still to come"}`, project_id: p.id });
  if (want("post")) for (const p of v.projects) for (const c of v.posts(p.id)) look("post", c, [[c.body, 2]], { title: `${c.author_name}, ${when(c.created_at)}`, text: `${p.name}: “${clip(quoted(c.body), 150)}”`, project_id: p.id, day: c.created_at.slice(0, 10) });
  if (want("risk") && !v.isManager) for (const p of v.projects) for (const r of v.risks(p.id)) look("risk", r, [[r.title, 3], [r.description, 1.5], [r.mitigation_plan, 1.5]], { title: r.title, text: `${p.name}, ${r.severity} risk`, project_id: p.id });
  if (want("pdd") && v.isPmo) for (const d of v.rows("epdd_pdds")) if (!d.removed_at) look("pdd", d, [[d.project_name, 3.5], [d.pdd_number, 4], [d.campus, 1.2, "site"], [d.initiated_by, 1.5, "author"]], { title: d.project_name, text: `${d.pdd_number} · ${money(d.grand_total)}`, project_id: d.linked_project_id || undefined });
  if (want("task") && v.isPmo) for (const t of v.rows("pmo_tasks")) if (!t.removed && !t.done) look("task", t, [[t.title, 3], [t.note, 1.5]], { title: t.title, text: t.due_date ? `due ${when(t.due_date)}` : "no date" });
  if (want("achievement") && v.isPmo) for (const a of v.rows("pmo_achievements")) if (!a.removed) look("achievement", a, [[a.title, 3], [a.details, 1.5]], { title: a.title, text: a.details });
  if (want("order") && v.isPmo) for (const r of v.rows("inventory_items")) if (!r.sap_deleted) look("order", r, [[v.itemName(r), 3], [r.description, 3], [r.supplier_name, 3], [String(r.po_number), 4]], { title: v.itemName(r), text: `${r.supplier_name}, ${money(r.total)}, ${r.delivery_status === "delivered" ? "delivered" : "not fully delivered"}`, project_id: r.project_id || undefined });
  if (want("sap") && v.sap.length) for (const s of v.sap) look("sap", { ...s, id: s.sap_id }, [[s.description, 3], [s.sap_id, 4]], { title: s.description, text: `SAP, FY 20${s.launch_year}, ${money(s.released)} released` });
  return out.sort((a, b) => b.score - a.score || String(b.day || "").localeCompare(String(a.day || "")));
}
export const MANY = { project: "project", past_project: "past project", document: "document", photo: "site photo", item: "item of a project", post: "post", risk: "risk", pdd: "proposal", task: "task", order: "order line", achievement: "PMO achievement", sap: "project in SAP" };
