// The assistant's words and figures: how it reads a visitor's words (typing mistakes included) and how it writes
// amounts, dates, lists and tables. Used by every part of src/ai. Nothing here knows about a role or a page.
import * as Brand from "../demoBrand.js";
import { convText } from "../demoMoney.js";

// ── amounts ──
// Amounts are kept in the data's base currency; main.jsx gives the formatter that knows the visitor's currency and rate.
let moneyText = (v) => `${(Number(v || 0) / 1e6).toLocaleString("en", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}M`;
export const setMoneyFormat = (f) => { if (typeof f === "function") moneyText = f; };
const NBSP = "\u00a0";
/** "USD 4.5M" for an amount of the data (base currency); the code and the figure never part at a line's end. */
export const money = (v) => moneyText(v).replace(" ", NBSP);
/** The visitor's "Make it yours" settings as they are now. */
export const brandNow = () => (typeof window !== "undefined" && window.__DEMO_BRAND__) || { currency: "USD", rate: 280, site: "campus", manager: "pm", office: "pmo", name: "" };
/** How many units of the base currency make one unit of the visitor's. */
export const rateNow = () => Number(brandNow().rate) || 1;
/** A text of the data (a post, a note) with its amounts in the visitor's currency. */
/** Figures of a document that stand without a currency ("Largest item: 19,700,000"): from 100,000 on they are amounts. */
const BARE = /(^|[^\d,.\p{L}\u00a0]|[^\u00a0\dA-Z]\s)(\d{3},\d{3}|\d{1,3}(?:,\d{3}){2,})(?![\d,]*\d)(?! ?(?:%|hours?|km|litres?|units?|pages?|people|visits?))/gu;
/** The sums of a proposal's checks are amounts at any size: "3 × 12,000 = 36,000", "(difference -36,000)". */
const SUMS = /(\d × | = |, entered |add up to |total says |\(difference )(-?)(\d{1,3}(?:,\d{3})+)/g;
const named = (s0) => { const s = rateNow() === 1 ? s0 : s0.replace(SUMS, (m, a, minus, n) => `${a}PKR ${minus}${n}`); return namedBare(s); };
const namedBare = (s) => (rateNow() === 1 ? s : s.replace(BARE, (m, a, n, at) => (/(?:PKR|USD|GBP|AED|EUR|SAR)\s?$/.test(s.slice(0, at) + a) ? m : `${a}PKR ${n}`)));
export const quoted = (s) => rateNow() === 1 ? String(s ?? "") : String(convText(named(String(s ?? "")), 1 / rateNow()) ?? "").replace(/\bPKR\s?(?=[\d-])/g, brandNow().currency + NBSP).replace(/\bPKR\b/g, brandNow().currency);

// ── the visitor's own words for site, manager and office ──
const SITE = Brand.SITE_WORDS || {}, MANAGER = Brand.MANAGER_WORDS || {}, OFFICE = Brand.OFFICE_WORDS || {};
export function ownWords() {
  const b = brandNow(), [site, sites] = SITE[b.site] || ["Site", "Sites"], [manager, managers] = MANAGER[b.manager] || ["Project Manager", "Project Managers"];
  return { site, sites, manager, managers, office: OFFICE[b.office] || "PMO", org: (b.name || "").trim() || "your organisation" };
}
/** The same words inside a sentence: "site", "project managers". The office keeps its capitals. */
export function lowWords() {
  const w = ownWords(), low = (x) => x[0].toLowerCase() + x.slice(1).toLowerCase();
  return { site: low(w.site), sites: low(w.sites), manager: low(w.manager), managers: low(w.managers), office: w.office, org: w.org };
}
/** The portal's own words in a text, exchanged for the visitor's ("Campus" → "Site"). */
export function inVisitorWords(text) {
  const w = ownWords(), low = (x) => x.toLowerCase();
  let s = String(text ?? "");
  if (w.site !== "Campus") s = s.replace(/\bCampuses\b/g, w.sites).replace(/\bCampus\b/g, w.site).replace(/\bcampuses\b/g, low(w.sites)).replace(/\bcampus\b/g, low(w.site));
  if (w.manager !== "Project Manager") s = s.replace(/\bProject Managers\b/g, w.managers).replace(/\bProject Manager\b/g, w.manager)
    .replace(/\bProject managers\b/g, w.managers[0] + low(w.managers.slice(1))).replace(/\bProject manager\b/g, w.manager[0] + low(w.manager.slice(1)))
    .replace(/\bproject managers\b/g, low(w.managers)).replace(/\bproject manager\b/g, low(w.manager));
  return w.office === "PMO" ? s : s.replace(/\bPMO\b/g, w.office);
}

/** "What does the PMO want from me?", "did anyone ask me for an update?", "do I owe anyone an answer?" */
export const ASKS_ME = / (?:wants?|wanted|needs?|needed|expects?|expected|require[sd]?|asks?|asked|asking|request(?:s|ed)?|waits?|waiting)(?: \w+){0,4} (?:from|of|for|on) me | (?:asks?|asked|asking|chas(?:ed?|ing)|remind(?:ed|ing)?) me | do i owe | (?:am i|are we) (?:being )?(?:asked|chased) | (?:requests?|questions?|reminders?) (?:\w+ )?(?:for|to) me | have i been asked | requests? (?:open |waiting )?for me | (?:have|has|did|do) i (?:\w+ )?(?:to )?(?:answer|answered|reply|replied|respond)(?: \w+){0,4} (?:pmo|office|anyone|anybody|everyone|everything|request|requests) /;

// ── stages ──
export const STAGE = { pdd_not_submitted: "Proposal not submitted", identified: "Proposal submitted", df_review: "Finance review", ed_review: "Executive review",
  mt_review: "Management review", approved: "Approved", closed: "Closed" };
/** Approved, for every count and total of the portal: the stage is Approved or Closed. */
export const isApproved = (p) => p.workflow_stage === "approved" || p.workflow_stage === "closed";
export const notBudgeted = (p) => /\bnon\b|\b(?:un|not )-?budgeted/i.test(p?.project_type || "");

// ── dates, lists, tables ──
export const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
export const capital = (s) => String(s)[0].toUpperCase() + String(s).slice(1);
/** "15 Oct 2026" */
export const dayText = (iso) => (iso ? `${+iso.slice(8, 10)} ${capital(MONTHS[iso.slice(5, 7) - 1].slice(0, 3))} ${iso.slice(0, 4)}` : "—");
/** "October 2026" of "2026-10…" */
export const monthText = (ym) => `${capital(MONTHS[+String(ym).slice(5, 7) - 1])} ${String(ym).slice(0, 4)}`;
/** A day inside a sentence: "9 October", and with the year when it is not this financial year's. */
export const when = (iso) => {
  if (!iso) return "";
  const d = String(iso).slice(0, 10), t = todayIso(), start = (m) => (+m.slice(5, 7) >= 7 ? +m.slice(0, 4) : +m.slice(0, 4) - 1);
  return `${+d.slice(8, 10)} ${capital(MONTHS[d.slice(5, 7) - 1])}${start(d) === start(t) ? "" : " " + d.slice(0, 4)}`;
};
export const todayIso = () => { const d = new Date(), p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
export const addDays = (iso, n) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((Date.parse(String(b).slice(0, 10)) - Date.parse(String(a).slice(0, 10))) / 864e5);
export const listOf = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]);
export const sumOf = (rows, f) => rows.reduce((s, r) => s + (Number(f(r)) || 0), 0);
export const countOf = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
/** "35%" of two amounts; nothing when there is no whole. */
export const share = (part, whole) => (whole > 0 ? `${Math.round((part / whole) * 100)}%` : "");
export const wordFor = (n) => ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][n] ?? String(n);
/** The first of a sorted list, and everyone level with it: leaders([["A", 2], ["B", 2], ["C", 1]], (x) => x[1]) → A and B. */
export const leaders = (sorted, value) => sorted.filter((x) => value(x) === value(sorted[0]));
/** Lines of a Markdown list, empty ones left out. */
export const bullets = (lines) => lines.filter(Boolean).map((l) => `- ${l}`).join("\n");
export const upperFirst = (s) => String(s).replace(/^(\W*)(\p{Ll})/u, (_, a, b) => a + b.toUpperCase());
/** A Markdown table; a "|" inside a cell would break it. */
export const tableOf = (head, rows) => `| ${head.join(" | ")} |\n| ${head.map(() => "---").join(" | ")} |\n${rows.map((r) => `| ${r.map((c) => String(c ?? "—").replace(/\|/g, "/").replace(/\s*\n\s*/g, " ")).join(" | ")} |`).join("\n")}`;
/** One line of at most `n` characters, cut between two words. */
export const clip = (text, n = 110) => {
  const t = String(text || "").replace(/\s+/g, " ").replace(/\|/g, "/").trim();
  return t.length > n ? t.slice(0, n - 2).replace(/\s+\S*$/, "") + " …" : t;
};

// ── reading words ──
/** Words that say nothing about what is asked. */
export const STOP_WORDS = new Set(("along either made a an the of on in at to for from by with and or is are was were be been being am do does did has have had having will would shall " +
  "can could may might it its itself there here that this these those them they their he she his her which what whats who whom whose when where how much " +
  "many me my mine i im we our ours us you your please kindly show list give tell display see view find know want like about across all any each every " +
  "some several both project projects portfolio portal demo system currently current now today presently so far just also then really actually exactly " +
  "right ok okay hi hello hey dear thanks thank good morning afternoon evening quick question if whether into up as us one ones thing things whole entire " +
  "together altogether combined capital capex yet still already only same very most more got get gets say said name names named called detail details " +
  "info information overview summary summarise summarize describe explain compare total totals overall per vs versus against whos theres thats anything " +
  "everything something things take takes lasts report proyect proyects wich whch waht wat hwo teh hte adn porject porjects projct projcts projet projets").split(" "));
/** Words a question is built of; a mistyped word is put right to one of these before a name. */
export const QUESTION_WORDS = new Set(("holds hold holding fewest worst best never board boards monitored monitoring watched budgeted released release releases paid payment payments spent spend spending cost costs budget budgets " +
  "approved approval approve finance financial executive management review reviews reviewed submitted proposal proposals closed completed complete " +
  "finished finish finishes finishing progress percent stage stages status pipeline overdue late later behind delayed delay delays schedule scheduled " +
  "track time ahead deadline deadlines manager managers manages manage managed managing responsible charge owner owns leader leads assigned unassigned " +
  "without site sites campus campuses location located largest biggest smallest cheapest highest lowest expensive risk risks critical high medium severe " +
  "serious mitigation planned plan plans month monthly week year january february march april june july august september october november december " +
  "cashflow cash flow remaining remain left unspent balance available requested request scope changed changes change revised pending outstanding invoices " +
  "carry carried forward investment investments past previous earlier attention trouble problem problems recent recently latest news update updates " +
  "updated happened start starts started starting begin begins ending ends health healthy performance performing priority charter charters active ongoing " +
  "running number count amount value worth price percentage share hold paused cancelled canceled stopped recommended recommendation overspent " +
  "deliverables average commence commenced commences rest remainder outside apart between exceeding exceed exceeds delivered tomorrow tonight quarter " +
  "stuck awaiting director trustee trustees owned excluding except passed approves approving approvals begun began delivery troubled remains execution " +
  "executing executed locations state close values finances financed recommend amounts monitors sizes retention patients speed shape score scores officer " +
  "closes comment comments message messages activity reporting reports recommends completes completing completion deliverable structural expected expect " +
  "deliver delivers offices lowest").split(" "));
/** Words of project names that are ordinary words too: alone they do not point to a project. */
export const GENERIC_WORDS = new Set(("access data report reporting visitor visitors switch unit units operation operations book books booking meeting meetings gate gates extension " +
  "extensions complex common commons core system systems record records store stores student students platform property display credit credits machine " +
  "machines returned card cards digital smart install installation installations replace replacement replacements structure structures platforms refresh " +
  "automation automations skill skills monitor coverage archive archives").split(" "));
/** Words that are the start of a longer word in a project name by accident. */
export const NO_PREFIX = new Set(("project projects level levels class green cool pain over base bound condition cond cover proper path audit auditor host disable serve serv lock auto arch mach muse " +
  "digit comp compl inst visit").split(" "));
/** Real words that look like a typing mistake of a known word: never put right. */
export const REAL_WORDS = new Set(("unbudgeted nonbudgeted excessive extensive exclusive excellent expansive intensive expansion furnished headers previously retain directory dealings " +
  "exception recording stated stating charged election programs programmes generate generates generating disable match loads court casts clone chose " +
  "hosted denial sending speaking spelling spreading exported computed compelled completely auditing suites suite setting settings packing stock stack " +
  "prime chains chance chapter repeated reversed extending expecting automatic machinery motivation layer serves latter latent mutilation execute " +
  "executes locate clinician commands reminder rejection competes expert contents staffing expensed truck detector cleanest clearest sharp slope vague " +
  "responsive loader trace rises consents revocation sterling effected spanning stills plays").split(" "));
export const NUMBERS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fifteen: 15, twenty: 20 };

/** The words of a text, small and plain: "can't" → "can not", "1.5m" → "1500000", "20%" → "20 percent". */
export const wordsOf = (text) => String(text ?? "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
  .replace(/\bcan['’]?t\b/g, "can not").replace(/\bwon['’]t\b/g, "will not")
  .replace(/\b(is|are|do|does|has|have|was|were|did|would|could|should)n['’]?t\b/g, "$1 not")
  .replace(/['’]s\b/g, "").replace(/['’]/g, "").replace(/%/g, " percent ").replace(/(\d),(?=\d{3}(?!\d))/g, "$1")
  .replace(/\b(\d+(?:\.\d+)?) ?(k|thousand|m|mn|million)\b/g, (_, n, unit) => String(Math.round(n * (/^[kt]/.test(unit) ? 1e3 : 1e6))))
  .replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);
/** The same word, singular or plural. */
export const sameWord = (a, b) => a === b || (a.length > 2 && b.length > 2 && (a + "s" === b || b + "s" === a));

/** Typing mistakes between two words: letters missing, added, wrong or swapped. */
export function distance(a, b) {
  const n = a.length, m = b.length;
  if (Math.abs(n - m) > 2) return 9;
  const d = Array.from({ length: n + 1 }, (_, i) => [i]);
  for (let j = 1; j <= m; j++) d[0][j] = j;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[n][m];
}
const ENDINGS = /(?:ers?|ors?|ings?|ed|ions?|ives?|ively|able|ments?|als?|ally|ly|ty|ness|ful|e|s|es)$/;
const stemOf = (w) => {
  for (let t; w.length > 4 && (t = w.replace(ENDINGS, "").replace(/(?:ion|ment|al|er|or|at|it)$/, "")) !== w && t.length > 2;) w = t;
  return w;
};
const endingOf = (w) => /(?:ers?|ors?|ings?|ed|ions?|ives?|ively|able|ments?|als?|ally|ly|ty|ness|ful)$/.exec(w)?.[0] || "";
/** The one known word a mistyped word means, or "" (short words, figures, real words and ties are left alone). */
export function corrected(word, known, minLength) {
  if (word.length < 4 || /\d/.test(word) || REAL_WORDS.has(word)) return "";
  let best = "", far = 9, tie = false;
  const end = endingOf(word);
  for (const k of known) {
    if (k[0] !== word[0] || (end && end !== endingOf(k) && stemOf(word) === stemOf(k))) continue;
    const s = distance(word, k), short = Math.min(word.length, k.length);
    if (s > (short >= 8 ? 2 : 1) || (short < minLength && [...word].sort().join() !== [...k].sort().join())) continue;
    if (s < far) { best = k; far = s; tie = false; }
    else if (s === far && k !== best && k.slice(0, 4) !== best.slice(0, 4)) tie = true;
  }
  return tie ? "" : best;
}

const SPOKEN = { USD: "US dollars", GBP: "pounds", EUR: "euros", AED: "dirhams", SAR: "riyals", QAR: "riyals", PKR: "rupees", INR: "rupees", CAD: "Canadian dollars", AUD: "Australian dollars" }, SIZE = { K: " thousand", M: " million", B: " billion" };
/** "USD 187.1K" as "Listen" reads it: "187.1 thousand US dollars" (rules/assistant.mjs, speech.js). */
export const speakAmounts = (t) => { const c = brandNow().currency; return String(t).replace(new RegExp(`(?:\\b${c})[\\s\\u00a0]*(-?[\\d,]+(?:\\.\\d+)?)([KMB])?\\b`, "g"), (_, n, k) => `${n.replace(/,/g, "").replace(/\.0$/, "")}${SIZE[k] || ""} ${SPOKEN[c] || c}`); };
if (typeof window !== "undefined") window.__DEMO_SPEAK__ = speakAmounts;
