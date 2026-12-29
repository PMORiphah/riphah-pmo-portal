// Which projects, people, sites, suppliers or codes a question names, however they are typed: "skills lab", "the exam hall",
// "nadia", "Riversde", "ET.272010-05". What is found is taken out of the question; `rest` is what remains to be understood.
import { headsOf } from "./ownWork.js";
import { GENERIC_WORDS, NO_PREFIX, QUESTION_WORDS, STOP_WORDS, corrected, sameWord, wordsOf } from "./say.js";

const TITLES = /^(dr|mr|mrs|ms|engr|prof|professor|sir|madam|miss)$/;
/** Words that belong to the kind of thing, not to the one meant. */
const COMMON = new Set("upgrade upgradation replacement renovation refurbishment furniture equipment installation lab labs laboratory hall library hospital hostel hostels block office system systems supply works work new phase centre center room rooms building campus".split(" "));
/** Words of questions about the newer pages: like QUESTION_WORDS, never a typing mistake of a name. */
export const MORE_WORDS = new Set(("task tasks goal goals todo todos photo photos picture pictures image images video videos supplier suppliers vendor vendors contractor contractors inventory item items order orders " +
  "ordered ordering arrive arrived arrives arriving stock achievement achievements achieved benefit benefits revenue income return difference differences differ differs document documents file files " +
  "quotation quotations quote quotes brief briefs briefing email emails mail letter letters draft write writing wrote compose reminder remind minutes invoice agenda history record recorded log logs " +
  "signed proposal proposals waiting returned back sent changed change changes changing add adding edit editing delete remove create creating upload uploading download export import print share sharing " +
  "password sign login logout theme dark light colour colours color phone mobile team member members people person staff role roles access allowed page pages where button menu search find open opens " +
  "money rich poor expensive bought buy buys purchase purchases purchased purchasing equipment asset assets service services material materials site sites follow follows following followed experience " +
  "student students patient patients lesson lessons learned meeting board report reports monthly weekly daily week weeks month months quarter year years clear clears cleared free paid pays paying payee payees " +
  "tax taxes net gross invoice invoices price prices older oldest newer newest biggest first last best worst focus worry worried concern concerns matter matters urgent important help thanks story history").split(" "));
/** Words of project names that are questions of their own ("follow ups"). */
const FALSE_FRIENDS = /\bfollow[- ]?ups?\b|\bset[- ]?ups?\b|\bcatch(?:es)?[- ]?ups?\b|\bstart[- ]?ups?\b|\bback[- ]?ups?\b|\bsum(?:s|med)?[- ]?ups?\b/gi;

/** One spelling for what people write in many ways. */
const even = (s) => String(s || "").replace(/\bwi[- ]?fi\b/gi, "wifi").replace(/\be[- ]?books?\b/gi, "ebook").replace(/\bx[- ]?rays?\b/gi, "xray").replace(/\bfit[- ]?outs?\b/gi, "fitout");
const cut = (words, from, n) => words.splice(from, n, ...Array(n).fill(""));
/** Where the words of `phrase` stand next to each other in `words`; -1 when they don't. */
const at = (words, phrase) => { for (let i = 0; i + phrase.length <= words.length; i++) if (phrase.every((w, k) => sameWord(words[i + k], w))) return i; return -1; };

/** The names a person may ask about, ready to be compared. Built once for every view of the data. */
function indexOf(v) {
  if (v.names) return v.names;
  const list = [], add = (kind, row, name) => { const words = wordsOf(even(name)).filter((w) => !TITLES.test(w)); if (words.length) list.push({ kind, row, name, words }); };
  for (const p of v.projects) add("project", p, p.name);
  for (const p of v.past) add("past", p, p.name);
  for (const p of v.rows("epdd_pdds")) add("proposal", p, p.project_name);
  for (const s of new Set([...v.rows("campuses").map((c) => c.name), ...v.projects.map((p) => p.campus), ...v.past.map((p) => p.campus)].filter(Boolean))) add("site", s, s);
  for (const u of v.people) if (u.full_name && !/\b(admin|office|demo|guest|test)\b/i.test(u.full_name)) add("person", { id: u.id, name: u.full_name }, u.full_name);
  const seen = new Set(v.people.map((u) => u.full_name)), team = v.setting("team_config") || {};
  for (const [key, m] of Object.entries(team)) if (m?.name && !seen.has(m.name)) { seen.add(m.name); add("person", { id: null, name: m.name, team: key }, m.name); }
  for (const p of v.past) if (p.pm_name && !seen.has(p.pm_name)) { seen.add(p.pm_name); add("person", { id: p.pm_user_id || null, name: p.pm_name }, p.pm_name); }
  for (const s of new Set([...v.rows("inventory_items").map((x) => x.supplier_name), ...v.rows("project_payments").map((x) => x.payee), ...v.rows("pmo_pr_documents").map((x) => x.approved_vendor)].filter(Boolean))) add("supplier", s, s);
  // How many names of its kind share a word: a word that only one name has points to it alone.
  const count = {}, tally = (kind, w) => { const k = `${kind}/${w}`; count[k] = (count[k] || 0) + 1; };
  for (const e of list) for (const w of new Set(e.words)) { tally(e.kind, w); if (e.kind === "project") { tally("past", w); if (!list.some((x) => x.kind === "proposal" && x.name === e.name)) tally("proposal", w); } }
  const places = new Set(list.filter((e) => e.kind === "site").flatMap((e) => e.words));
  for (const e of list) e.weights = e.words.map((w, i) => {
    const plain = STOP_WORDS.has(w) || /^\d$/.test(w) || w.length < 2;
    return plain ? 0 : (1 / (count[`${e.kind}/${w}`] || 1)) * (e.kind === "site" && e.words.length === 1 ? 1 : e.kind !== "site" && e.kind !== "person" && places.has(w) ? 0.3 : e.kind === "supplier" && i ? 0.35 : GENERIC_WORDS.has(w) || QUESTION_WORDS.has(w) || MORE_WORDS.has(w) ? 0.3 : COMMON.has(w) ? 0.45 : 1);
  });
  const own = new Set(headsOf(v).words), all = new Set([...COMMON, ...own, ...list.flatMap((e) => e.words)]), known = new Set(list.flatMap((e) => (e.kind === "proposal" ? [] : e.words)).filter((w) => w.length > 3));
  return (v.names = { list, known, all, own, sites: new Set(list.filter((e) => e.kind === "site").flatMap((e) => e.words)) });
}

/** Names in a text. `wide` also looks into SAP's ten years (only when the question is about SAP or an earlier year). */
export function findNames(text, v, { wide = false } = {}) {
  const ix = indexOf(v), out = { projects: [], past: [], proposals: [], sites: [], people: [], suppliers: [], sap: [], pos: [], unsure: [], how: "" };
  let t = even(String(text || "").replace(FALSE_FRIENDS, " "));
  const joined = /\b(and|or|vs|versus|compare|compared|with|than|between)\b|[,;&/+]/i.test(t);
  // Codes first: a project ID, a proposal number, a purchase order.
  t = t.replace(/\b(e[tu])[ .]?(\d{6})[- ]?(\d{2})\b/gi, (_, a, b, c) => {
    const code = `${a.toUpperCase()}.${b}-${c}`, p = v.projects.find((x) => x.code === code), was = v.past.find((x) => x.code === code), s = v.sap.find((x) => x.sap_id === code);
    if (p) out.projects.push(p); else if (was) out.past.push(was); if (s) out.sap.push(s);
    if (!p && !was && !s) out.unsure.push(code); else out.how = "code";
    return " ";
  }).replace(/\bpdd[- ]?(20\d\d)?[- ]?(\d{1,3})\b/gi, (all, y, n) => {
    const d = v.rows("epdd_pdds").find((x) => Number(String(x.pdd_number).split("-").pop()) === Number(n));
    if (d) { out.proposals.push(d); out.how = "code"; } else out.unsure.push(all.toUpperCase());
    return " ";
  }).replace(/\b([a-z]{2,4})[- ]?(\d{3,6})\b/gi, (all, a, n) => {
    const s = v.sap.find((x) => x.sap_id === `${a.toUpperCase()}-${n}`);                                   // the older projects of SAP: "CPX-1804"
    if (!s) return all;
    out.sap.push(s); out.how = "code"; return " ";
  }).replace(/\b(4\d{9})\b/g, (_, n) => { const hit = v.rows("inventory_items").some((x) => String(x.po_number) === n); if (hit) out.pos.push(n); else out.unsure.push(n); return " "; });

  // Every word once: right as typed, or put right to a word that is known.
  const words = wordsOf(t).map((w) => (ix.own.has(w) || STOP_WORDS.has(w) || QUESTION_WORDS.has(w) || MORE_WORDS.has(w) || ix.known.has(w) || w.length < 5 ? w : corrected(w, ix.known, 5) || w));
  const take = (e, i, n) => {
    const bag = { project: out.projects, past: out.past, proposal: out.proposals, site: out.sites, person: out.people, supplier: out.suppliers }[e.kind];
    if (bag && !bag.includes(e.row)) bag.push(e.row);
    if (i >= 0) cut(words, i, n);
  };
  // Names written out in full, the longest first. The same name can stand for this year's project, a past one and its proposal.
  for (const e of ix.list.slice().sort((a, b) => b.words.length - a.words.length)) {
    if (e.words.length === 1) continue;
    const i = at(words, e.words);
    if (i < 0) continue;
    const twins = ix.list.filter((x) => x !== e && x.kind !== e.kind && x.words.join(" ") === e.words.join(" "));
    take(e, i, e.words.length); twins.forEach((x) => take(x, -1)); out.how ||= "full";
  }
  // Names in part: what counts is how much the words point to one name, and whether they stand together.
  const reach = (e) => {
    const hit = e.words.map((w) => words.findIndex((x) => x && (sameWord(x, w) || (x.length >= 4 && w.length > x.length + 1 && w.startsWith(x) && !NO_PREFIX.has(x) && !QUESTION_WORDS.has(x) && !MORE_WORDS.has(x) && !COMMON.has(x)))));
    let score = 0, n = 0, run = 1, best = 1;
    hit.forEach((i, k) => { if (i < 0) return; if (e.weights[k]) n++; score += e.weights[k] * (sameWord(words[i], e.words[k]) ? 1 : 0.8); run = k && hit[k - 1] >= 0 && i === hit[k - 1] + 1 ? run + 1 : 1; best = Math.max(best, run); });
    if (n < 2) best = 1;
    return { e, hit: hit.filter((i) => i >= 0), n, score: score + (best > 1 ? 0.45 * (best - 1) : 0), all: hit.every((i, k) => i >= 0 || !e.weights[k]) };
  };
  for (const kinds of [["person"], ["supplier"], ["project", "past"], ["site"], ["proposal"]]) {
    for (let round = 0; round < 3; round++) {
      const found = ix.list.filter((e) => kinds.includes(e.kind)).map(reach).filter((r) => (r.n >= 2 && r.score >= 0.75) || (r.n >= 1 && r.score >= 0.85) || (r.all && r.n && r.score >= 0.6)).sort((a, b) => b.score - a.score || (a.e.kind === "past" ? 1 : 0) - (b.e.kind === "past" ? 1 : 0));
      if (!found.length) break;
      // A second project on one leftover word only counts when the question joins two things ("the chairs and the lights").
      if (round && kinds[0] === "project" && !joined && found[0].n < 2) break;
      const top = found[0], same = found.filter((r) => r.score > top.score * 0.85 && r.e.words.join() !== top.e.words.join() && r.hit.some((i) => top.hit.includes(i)));
      if (same.length && !top.all) { out.unsure.push(...[top, ...same].slice(0, 6).map((r) => ({ kind: r.e.kind, row: r.e.row, name: r.e.name }))); for (const i of top.hit) words[i] = ""; break; }
      take(top.e, -1); for (const x of ix.list) if (x !== top.e && x.kind !== top.e.kind && x.words.join() === top.e.words.join()) take(x, -1);
      for (const i of top.hit) words[i] = ""; out.how ||= "part";
    }
  }
  if (wide && !out.projects.length && !out.past.length && !out.sap.length) {
    const left = words.filter((w) => w && !STOP_WORDS.has(w) && !QUESTION_WORDS.has(w) && !/^(sap|year|years|spent|over|under|status)$/.test(w));
    if (left.length) {
      const near = v.sap.map((s) => ({ s, w: wordsOf(s.description) })).map(({ s, w }) => ({ s, n: left.filter((x) => w.some((y) => sameWord(x, y) || (x.length > 3 && y.startsWith(x)) || (y.length > 3 && x.startsWith(y)))).length }));
      const most = Math.max(0, ...near.map((x) => x.n));
      if (most && most >= Math.min(2, left.length)) { out.sap.push(...near.filter((x) => x.n === most).map((x) => x.s)); out.sapWords = left; }
    }
  }
  // "Biology lab at Westfield": the site only says which project is meant.
  const about = [...out.projects, ...out.past];
  if (about.length === 1) out.sites = out.sites.filter((s) => s !== about[0].campus && !wordsOf(s).every((w) => wordsOf(about[0].name).some((x) => sameWord(x, w))));
  // "Hospital projects": one word of a site's name is enough when no other site has it.
  if (!about.length && !out.unsure.length && !out.sites.length) for (const w of ix.sites) {
    const i = w === "office" || w === "central" ? -1 : words.findIndex((x) => x && sameWord(x, w)), of = ix.list.filter((e) => e.kind === "site" && e.words.some((x) => sameWord(x, w)));
    if (i >= 0 && of.length === 1) { take(of[0], i, 1); out.how ||= "part"; break; }
  }
  // "The library": a plain word, but only one of this year's projects has it. Several have it: `shared`, and which one is asked back.
  if (!about.length && !out.unsure.length && !out.sites.length) for (const w of COMMON) {
    if (QUESTION_WORDS.has(w) || !new RegExp(`\\b(the|this|that|our|my) (?:\\w+ )?${w}s?\\b`, "i").test(t) || !words.some((x) => sameWord(x, w))) continue;
    const with_ = ix.list.filter((e) => e.kind === "project" && e.words.some((x) => sameWord(x, w)));
    if (with_.length === 1) { take(with_[0], -1); cut(words, words.findIndex((x) => sameWord(x, w)), 1); out.how = "part"; about.push(with_[0].row); break; }
    if (with_.length > 1 && with_.length <= 6) { out.shared = { one: !new RegExp(`\\b${w}s? (?:projects|works)\\b|\\b${w}s\\b`, "i").test(t), word: w, names: with_.map((e) => ({ kind: e.kind, row: e.row, name: e.name })) }; break; }
  }
  // A word that a few names share ("dental"): the question can be asked back.
  if (!about.length && !out.unsure.length && !out.shared) for (const w of words) {
    if (!w || w.length < 4 || STOP_WORDS.has(w) || QUESTION_WORDS.has(w) || MORE_WORDS.has(w) || COMMON.has(w)) continue;
    const few = ix.list.filter((e) => (e.kind === "project" || e.kind === "past") && e.words.some((x) => sameWord(x, w)));
    if (few.length > 1 && few.length <= 6) { out.shared = { one: new RegExp(`\\b(the|this|that|our|my) (?:\\w+ )?${w}\\b(?! projects| works)`, "i").test(t), word: w, names: few.map((e) => ({ kind: e.kind, row: e.row, name: e.name })) }; break; }
  }
  out.words = words.filter(Boolean);
  out.rest = ` ${out.words.join(" ")} `;
  out.any = !!(out.projects.length || out.past.length || out.people.length || out.sites.length || out.suppliers.length || out.proposals.length || out.sap.length || out.pos.length);
  return out;
}
