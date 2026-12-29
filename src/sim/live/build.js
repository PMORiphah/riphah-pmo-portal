// PMO Simulation (live data): the narration, generated at launch from the snapshot. PUBLIC, no data.
// Owner: B3a. Spec: contract §F.1.
//
// buildNarration(snapshot) fills the templates of lines.js with the plan's figures. Each slot has
// three forms: `cap` (caption), `say` (spoken, before sayText) and `screen` (exactly as the screen
// prints it, for the figure checks). The speech is the caption template with the say forms, then
// sayText() on the whole text; the word count is the director's (whitespace split). Every line gets
// its candidates in order: the data-selected main line, its fallbacks, then the figure-free bare line
// (none for the critical opening and dashboard lines). The rehearsal may move a line's `use` to a
// later candidate; caption, speech, words, figures and short always read the candidate in use.
// buildNarration(snapshot, { shared: true }) (a copy the PMO shared with guests) says the data's date
// where the live text says "current" (lines.js SHARED_TEXTS); the plan is the same.
import { LINES, CLOSING_SCENE, chapterOfScene, SHARED_TEXTS, chaptersOf, orderOf } from "./lines.js";
import { PACK_SLOTS, packVars } from "../packs/index.js";
import { fmtM, fmtFull, fmtP1, fmtMcc, pctRound, fmtDayGB } from "./format.js";
import { sayText, sayMillions, sayPercent, sayInt, sayDate, sayCampus, countWords } from "./say.js";
import { project, compact, fmtClock, COMPACT_AT } from "./timing.js";

const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
const millionsCap = (n) => fmtM(n).replace(/M$/, "") + " million";
/** Next to a figure that has said its unit: "92.5" after "235.5 million approved". */
const bareM = (n) => ({ cap: fmtM(n).replace(/M$/, ""), say: sayMillions(n).replace(/ million$/, "") });
/** "36.0%" → "36 percent", "36.4%" → "36.4 percent". */
const percentCap = (text) => String(text).replace(/%$/, "").replace(/\.0+$/, "") + " percent";
const countSay = (n, one, many = one + "s") => `${sayInt(n)} ${n === 1 ? one : many}`;

const HOLDERS = { in_df: "Director Finance", in_ed: "the Executive Director", in_mt: "the Managing Trustee" };

/** The slot catalogue: (plan, env) → { cap, say, screen } (screen: a string, an object of named
 *  forms with `default`, or null when nothing on screen can be checked). */
export const SLOTS = {
  // "19 Oct 2026" on screen, "nineteenth October" spoken (said only by a shared copy's opening).
  dateText: (p) => ({ cap: p.asOf.dateText, say: sayDate(p.asOf.pktDate, Number(String(p.asOf.pktDate).slice(0, 4))), screen: null }),
  hhmm: (p) => ({ cap: p.asOf.hhmm, say: p.asOf.hhmm, screen: null }),

  capexM: (p) => ({ cap: millionsCap(p.dashboard.capexTotal), say: sayMillions(p.dashboard.capexTotal), screen: fmtM(p.dashboard.capexTotal) }),
  capexN: (p) => ({ cap: plural(p.dashboard.capexCount, "capital project"), say: countSay(p.dashboard.capexCount, "capital project"), screen: `${p.dashboard.capexCount} projects` }),
  // ", 3 closed" after the project count (PCDs Received card); nothing when none has closed or the
  // card shows a typed figure (then there is nothing to check it against). 
  closedN: (p) => {
    const d = p.dashboard, n = d.closedLive ? d.closedN : 0;
    if (!(n > 0)) return { cap: "", say: "", screen: null };
    return { cap: `, ${n} ${n === 1 ? "PCD" : "PCDs"} received`, say: `, ${sayInt(n)} ${n === 1 ? "PCD" : "PCDs"} received`, screen: `${n} of ${d.capexCount} projects` };
  },

  invCount: (p) => ({ cap: plural(p.investments.invN, "project"), say: countSay(p.investments.invN, "project"), screen: String(p.investments.invN) }),

  pddNot: (p) => { const n = p.pdd.notSubmitted, w = n === 1 ? "project still owes its PDD" : "projects still owe their PDD"; return { cap: `${n} ${w}`, say: `${sayInt(n)} ${w}`, screen: String(n) }; },
  revAre: (p) => { const n = p.pdd.reviewerN, w = n === 1 ? "waits" : "wait"; return { cap: `${n} ${w}`, say: `${sayInt(n)} ${w}`, screen: { default: String(n), list: plural(n, "project") } }; },
  holder: (p) => ({ cap: HOLDERS[p.pdd.reviewer] || "reviewers", say: HOLDERS[p.pdd.reviewer] || "reviewers", screen: null }),

  releasedM: (p) => ({ cap: millionsCap(p.payments.released), say: sayMillions(p.payments.released), screen: fmtM(p.payments.released) }),
  approvedM: (p) => ({ cap: millionsCap(p.payments.approved), say: sayMillions(p.payments.approved), screen: fmtM(p.payments.approved) }),
  releasedN: (p) => ({ ...bareM(p.payments.released), screen: fmtM(p.payments.released) }),
  // Payments of a few projects are said as such: their total would sound like the year's.
  paidClause: (p) => {
    const n = p.payments.paidProjects, screen = fmtM(p.payments.paidTotal), few = n === 0 ? "no payment entered yet" : `payments entered for ${n === 1 ? "one project" : `${sayInt(n)} projects`} so far`;
    if (n <= 3) return { cap: few, say: few, screen };
    const m = bareM(p.payments.paidTotal);
    return { cap: `${m.cap} paid`, say: `${m.say} paid`, screen };
  },

  peaks: (p) => ({ cap: p.cashflow.peaked ? "peaked" : "peaks", say: p.cashflow.peaked ? "peaked" : "peaks", screen: null }),
  peakMonth: (p) => ({ cap: p.cashflow.monthName, say: p.cashflow.monthName, screen: p.cashflow.peakLabel }),
  peakM: (p) => ({ cap: millionsCap(p.cashflow.peakTotal), say: sayMillions(p.cashflow.peakTotal), screen: fmtM(p.cashflow.peakTotal) }),

  alias: (p) => ({ cap: p.story.alias, say: p.story.alias, screen: p.story.aliasScreen }),
  stageWord: (p) => {
    const w = p.story.stage === "closed" ? "Closed" : "Approved";
    return { cap: w, say: w, screen: w };
  },
  releasedState: (p) => {
    const s = p.story.releasedState;
    const w = s === "full" ? "fully released" : s === "partly" ? "partly released" : "not yet released";
    const screen = { default: p.story.released > 0 ? fmtFull(p.story.released) : "—" };   // App strip: em dash for nothing
    if (s === "full") screen.approved = fmtFull(p.story.released);
    return { cap: w, say: w, screen };
  },
  pct: (p) => ({ cap: percentCap(fmtP1(p.story.pct)), say: sayPercent(fmtP1(p.story.pct)), screen: fmtP1(p.story.pct) }),
  nTasks: (p) => ({ cap: plural(p.wbs.tasks, "task"), say: countSay(p.wbs.tasks, "task"), screen: plural(p.wbs.tasks, "task") }),
  wbsName: (p) => ({ cap: p.wbs.name, say: p.wbs.name, screen: null }),
  tag: (p) => ({ cap: p.story.tag, say: p.story.tag, screen: { default: null, pct: p.story.pct > 0 ? fmtP1(p.story.pct) : "—" } }),
  due: (p) => { const w = p.story.endPassed ? "was due" : "is due"; return { cap: w, say: w, screen: null }; },
  endDay: (p) => {
    // The year is said only when the day is more than half a year away: "31 January" is the coming one.
    const iso = String(p.story.endDate), y = Number(iso.slice(0, 4)), near = Math.abs(Date.parse(iso) - Date.parse(p.asOf.pktDate)) < 183 * 864e5, asY = near ? y : Number(p.asOf.pktDate.slice(0, 4));
    const [, m, d] = iso.split("-").map(Number);
    const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    return { cap: `${d} ${MONTHS[m - 1]}${y !== asY ? " " + y : ""}`, say: sayDate(iso, asY), screen: fmtDayGB(iso) };
  },
  withPct: (p) => ({ cap: String(p.performance.withPct), say: sayInt(p.performance.withPct), screen: null }),
  rowsShown: (p) => ({ cap: String(p.performance.rowsShown), say: sayInt(p.performance.rowsShown), screen: null }),

  lateMost: (p) => { const w = p.performance.variant === "all" ? "All" : "Most"; return { cap: w, say: w, screen: null }; },

  openN: (p) => ({ cap: plural(p.risks.open, "open risk"), say: countSay(p.risks.open, "open risk"), screen: `${p.risks.open} open` }),
  // "Of them" only when every critical one is open (the page counts a mitigated one as critical too).
  critN: (p) => {
    const { open, critical: n, criticalOpen } = p.risks, all = n === criticalOpen;
    const w = (x) => (n === 0 ? (open === 1 ? "and it is not critical" : "none of them critical") : all && open === 1 ? "and it is critical" : `${x} ${all ? "of them" : "rated"} critical`);
    return { cap: w(n), say: w(sayInt(n)), screen: `${n} critical` };
  },

  campusN: (p) => ({ cap: String(p.compare.campusCount), say: sayInt(p.compare.campusCount), screen: `${p.compare.campusCount} campuses` }),
  pickN: (p) => ({ cap: String(p.compare.columns.length), say: sayInt(p.compare.columns.length), screen: null }),
  A: (p, env) => leaderSlot(p, env, "A"),
  R: (p, env) => leaderSlot(p, env, "R"),
  S: (p, env) => leaderSlot(p, env, "S"),
  T: (p, env) => leaderSlot(p, env, "T"),

  assignCampus: (p, env) => ({ cap: p.assign.campus, say: sayCampus(p.assign.campus, env.campuses), screen: p.assign.campus }),
  toAssign: (p) => ({ cap: String(p.assign.toAssign), say: sayInt(p.assign.toAssign), screen: `${plural(p.assign.toAssign, "project")} will be assigned` }),
  leftAlone: (p) => ({ cap: String(p.assign.leftAlone), say: sayInt(p.assign.leftAlone), screen: `${p.assign.leftAlone} left alone` }),

  // Who can sign in, as the page's headline counts them.
  signInN: (p) => { const w = (x) => `${x} ${p.users.signIn === 1 ? "person" : "people"} can sign in`; return { cap: w(p.users.signIn), say: w(sayInt(p.users.signIn)), screen: w(p.users.signIn) }; },
  pmName: (p, env) => {
    const r = p.users.row, said = env.say && typeof env.say[r.userId] === "string" && env.say[r.userId].trim();
    return { cap: r.fullName, say: said || r.fullName, screen: r.fullName };
  },
  pmN: (p) => ({ cap: plural(p.users.row.assigned, "project"), say: countSay(p.users.row.assigned, "project"), screen: plural(p.users.row.assigned, "project") }),

  pastOpen: (p) => { const n = p.past.open, w = ` project${n === 1 ? "" : "s"} open`; return { cap: (n || "no") + w, say: (n ? sayInt(n) : "no") + w, screen: String(n) }; },
  noProg: (p) => ({ cap: String(p.past.noProgress), say: sayInt(p.past.noProgress), screen: String(p.past.noProgress) }),

  galleryItems: (p) => {
    const g = p.gallery, n = g.total;
    const what = n === 1 ? (g.videos === 1 ? "video" : "photo")
      : g.videos === 0 ? "photos" : g.photos === 0 ? "videos" : "photos and videos";
    // The strongest of all there are: "50 of 320 photos and videos".
    if (g.of) return { cap: `${n} of ${g.of} photos and videos`, say: `${sayInt(n)} of ${sayInt(g.of)} photos and videos`, screen: String(n) };
    return { cap: `${n} ${what}`, say: `${sayInt(n)} ${what}`, screen: String(n) };
  },
  galleryCampus: (p, env) => ({ cap: p.gallery.campus, say: sayCampus(p.gallery.campus, env.campuses), screen: p.gallery.campus }),
  galleryAlias: (p) => ({ cap: p.gallery.alias, say: p.gallery.alias, screen: p.gallery.aliasScreen }),

  Month: (p) => ({ cap: p.report.month, say: p.report.month, screen: p.report.kind === "published" ? "Published" : "Draft" }),
  ...PACK_SLOTS,
};

function leaderSlot(p, env, key) {
  const campus = p.compare.leaders[key];
  const row = (p.compare.rows || []).find((r) => r.campus === campus) || {};
  const share = `${pctRound(row.releasedRate)} of DF Recommended`;
  const screen = key === "R" ? { default: `PKR ${fmtMcc(row.released)}` }
    : key === "S" || key === "T" ? { default: share }
      : { default: `PKR ${fmtMcc(row.bac)}`, released: `PKR ${fmtMcc(row.released)}`, share };
  return { cap: campus, say: sayCampus(campus, env.campuses), screen };
}

/** Values for the {var}s of selectors. */
function varsOf(p) {
  return {
    storyId: p.story?.id, reviewer: p.pdd.reviewer, cell: p.risks.cell, rowId: p.risks.rowId,
    A: p.compare.leaders.A, R: p.compare.leaders.R, S: p.compare.leaders.S, T: p.compare.leaders.T,
    assignCampus: p.assign.campus, username: p.users.row?.username, reportId: p.report.id,
    galleryCampus: p.gallery.campus, firstPhotoId: p.gallery.firstPhotoId,
    ...packVars(p),
  };
}
const cssStr = (v) => String(v).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
/** Fill {var}s; null when one is missing. */
function fillVars(text, vars, esc = (v) => v) {
  let missing = false;
  const out = String(text).replace(/\{(\w+)\}/g, (_, k) => {
    const v = vars[k];
    if (v == null || v === "") { missing = true; return ""; }
    return esc(String(v));
  });
  return missing ? null : out;
}

const SLOT_RE = /\{(\w+)\}/g;
const slotsIn = (t) => [...String(t || "").matchAll(SLOT_RE)].map((m) => m[1]);

class Filler {
  constructor(plan, env) { this.plan = plan; this.env = env; this.cache = new Map(); }
  slot(name) {
    if (!this.cache.has(name)) {
      const f = SLOTS[name];
      if (!f) throw new Error(`narration: unknown slot {${name}}`);
      this.cache.set(name, f(this.plan, this.env));
    }
    return this.cache.get(name);
  }
  text(template, form) {
    return String(template).replace(SLOT_RE, (_, k) => { const v = this.slot(k)[form]; return v == null ? "" : String(v); });
  }
  figure(spec, vars) {
    const at = spec.indexOf("@");
    const key = spec.slice(0, at), sel = spec.slice(at + 1);
    const [name, form] = key.split(".");
    const s = this.slot(name).screen;
    const screen = s == null ? null : typeof s === "string" ? (form ? null : s) : s[form || "default"];
    if (screen == null || screen === "") return null;
    const where = fillVars(sel, vars, cssStr);
    return where ? { slot: key, where, screen: String(screen) } : null;
  }
}

function makeCandidate(F, vars, name, template, specs, shortTemplate, minHold) {
  const caption = F.text(template, "cap").replace(/\s+/g, " ").trim();
  const speech = sayText(F.text(template, "say")).replace(/\s+/g, " ").trim();
  const words = countWords(speech);
  const st = shortTemplate == null ? template : shortTemplate;
  const sCaption = F.text(st, "cap").replace(/\s+/g, " ").trim();
  const sSpeech = sayText(F.text(st, "say")).replace(/\s+/g, " ").trim();
  const seen = new Set(), figures = [];
  for (const spec of specs || []) {
    const f = F.figure(spec, vars);
    const k = f && `${f.slot}@${f.where}`;
    if (f && !seen.has(k)) { seen.add(k); figures.push(f); }
  }
  const c = { name, caption, speech, words, figures, short: { caption: sCaption, speech: sSpeech, words: countWords(sSpeech) } };
  if (minHold != null) c.minHold = minHold;
  return c;
}

const LINE_FIELDS = ["caption", "speech", "words", "figures", "short"];
/** Gives a line its candidate-reading fields (caption, speech, words, figures, short, variant). */
function attachUse(line) {
  for (const k of LINE_FIELDS) {
    Object.defineProperty(line, k, { enumerable: true, configurable: true, get() { return this.candidates[this.use][k]; } });
  }
  Object.defineProperty(line, "variant", { enumerable: true, configurable: true, get() { return this.candidates[this.use].name; } });
  return line;
}

/** Moves a line to another candidate (the rehearsal's fallback step). Returns the line. */
export function useCandidate(line, index) {
  const i = Math.max(0, Math.min(line.candidates.length - 1, Math.floor(Number(index) || 0)));
  line.use = i;
  return line;
}

function buildLine(L, plan, F, vars) {
  const chapter = chapterOfScene(L.scene);
  const skip = !!(L.skipWhen && L.skipWhen(plan));
  const out = { id: L.id, scene: L.scene, chapter, minHold: L.minHold, extra: L.extra || 0, critical: !!L.critical,
    candidates: [], use: 0, skip, compact: false };
  const cands = [];
  const entry = skip ? null : L.main.find((e) => !e.when || e.when(plan));
  if (!skip && !entry) throw new Error(`narration: no line for ${L.id}`);
  if (entry) {
    const shortT = entry.short ?? L.short;
    cands.push(makeCandidate(F, vars, entry.name, entry.caption, [...(entry.figures || []), ...(entry.checks || [])], shortT, entry.minHold));
    for (const fb of L.fallbacks || []) {
      if (fb === "short") {
        const said = new Set(slotsIn(shortT));
        const figs = (entry.figures || []).filter((s) => said.has(s.split("@")[0].split(".")[0]));
        cands.push(makeCandidate(F, vars, "short", shortT, [...figs, ...(entry.checks || [])], shortT, entry.minHold));
      } else if (!fb.when || fb.when(plan)) {
        cands.push(makeCandidate(F, vars, fb.name, fb.caption, [...(fb.figures || []), ...(fb.checks || [])], fb.short ?? L.short, fb.minHold ?? entry.minHold));
      }
    }
  }
  if (L.bare != null) {
    const t = L.bare === "short" ? (entry ? (entry.short ?? L.short) : L.short) : L.bare;
    if (!t || slotsIn(t).length) throw new Error(`narration: ${L.id} has no figure-free bare line`);
    cands.push(makeCandidate(F, vars, "bare", t, [], t, entry?.minHold));
  }
  // The same text twice is one candidate (the first, which has the checks).
  const seen = new Set();
  out.candidates = cands.filter((c) => (seen.has(c.caption) ? false : (seen.add(c.caption), true)));
  return attachUse(out);
}

const totalWords = (lines) => lines.filter((l) => !l.skip).reduce((s, l) => s + (l.compact ? l.short.words : l.words), 0);
const r3 = (x) => Math.round(x * 1000) / 1000;

/** A line with a shared copy's texts in place of the live ones (same entries, conditions and figures). */
function sharedLine(L) {
  const t = SHARED_TEXTS[L.id];
  if (!t) return L;
  return { ...L, short: t.short ?? L.short,
    main: L.main.map((e) => (t.main && Object.prototype.hasOwnProperty.call(t.main, e.name) ? { ...e, caption: t.main[e.name] } : e)) };
}

/**
 * The narration for a validated snapshot (contract §F.1):
 *   { lines, scenes, chapters, totals: { words, at135, at150, atWpm }, compacted, notes }
 * shared: a copy the PMO shared with guests (its data may be days old; see SHARED_TEXTS).
 */
export function buildNarration(snapshot, { wpm = 135, shared = false } = {}) {
  const plan = snapshot?.plan;
  if (!plan || plan.v !== 1) throw new Error("narration: the snapshot has no plan");
  const tables = snapshot.tables || {};
  const env = { campuses: tables.campuses || [], say: snapshot.overrides?.say || {} };
  const F = new Filler(plan, env);
  const vars = varsOf(plan);
  const by = orderOf(plan), lines = LINES.map((L) => buildLine(shared ? sharedLine(L) : L, plan, F, vars)).sort((a, b) => by(a.scene, b.scene));

  const sceneNs = [...new Set(lines.map((l) => l.scene))].sort(by);
  const scenes = sceneNs.map((n) => {
    const ls = lines.filter((l) => l.scene === n);
    return { n, chapter: chapterOfScene(n), lines: ls.map((l) => l.id), minHold: ls.reduce((s, l) => s + l.minHold, 0),
      extra: ls.reduce((s, l) => s + l.extra, 0), start: 0, skip: ls.every((l) => l.skip),
      closing: n === CLOSING_SCENE };
  });

  const notes = [];
  for (const l of lines) {
    const sn = l.skip && LINES.find((L) => L.id === l.id).skipNote;
    const note = typeof sn === "function" ? sn(plan) : sn;
    if (note && !notes.includes(note)) notes.push(note);
  }
  if (plan.assign.variant === "other") notes.push(`Assign PM uses a campus outside the compared three (${plan.assign.campus}).`);
  if (plan.assign.variant === "none" && plan.assign.campus) notes.push("Assign PM: no campus has a project without a manager.");
  for (const name of plan.flags.overrideRejected || []) notes.push(`A launcher choice was not accepted: ${name}.`);

  const compacted = compact(lines, scenes, { wpm: 135 });
  for (const id of compacted) lines.find((l) => l.id === id).compact = true;
  const p135 = project(lines, scenes, 135), p150 = project(lines, scenes, 150), pW = project(lines, scenes, wpm);
  for (const s of scenes) s.start = r3(pW.scenes.find((x) => x.n === s.n).start);
  const chapters = chaptersOf(plan).map((c) => ({ n: c.n, title: c.title, scenes: [...c.scenes], start: r3(pW.chapters.find((x) => x.n === c.n).start) }));
  if (compacted.length) notes.push(`Short lines used to fit: ${compacted.join(", ")}.`);
  if (p135.total > COMPACT_AT) notes.push(`Projected ${fmtClock(p135.total)} at 135 wpm; shorter lines will be used if the voice is slow.`);

  return {
    lines, scenes, chapters,
    totals: { words: totalWords(lines), at135: r3(p135.total), at150: r3(p150.total), atWpm: r3(pW.total), wpm },
    compacted, notes,
  };
}
