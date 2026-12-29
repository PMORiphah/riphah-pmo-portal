// The "Enhance" helper of the demo: puts a task, a note or an achievement into clear office English by rules, in the page.
// It mends spelling, grammar, capitals and punctuation, cuts padding, and can make a text shorter, more formal, fuller or
// plainer. Every figure, date, code, name and address of the original stays; a text it cannot improve is left alone.
import { checkFacts, tidy } from "./writerFacts.js";
import { SPELLING, SHORT_FORMS, REAL, VOCABULARY } from "./writerWords.js";
import { PREPARED } from "./prepared.js";
import { distance } from "./say.js";

const LIMIT = { title: 300, note: 4000, details: 5000 };
const cap = (s) => s.replace(/^([^\p{L}\p{N}\uE000-\uF8FF]*)(\p{Ll})/u, (_, a, b) => a + b.toUpperCase());
const like = (from, to) => (/^\p{Lu}/u.test(from) && !/^I$/.test(from) ? cap(to) : to);

// ── nouns and verbs the grammar rules know ──
const PEOPLE = "supplier|vendor|contractor|consultant|client|architect|engineer|electrician|plumber|manufacturer|dealer|auditor|director|manager|project manager|site engineer|registrar|dean|librarian|committee|board|department|university|hospital|university hospital|finance team|it team|site team|legal team|procurement team";
const THINGS = "report|monthly report|progress report|inspection report|site report|test report|status report|quotation|letter|award letter|invoice|contract|schedule|work plan|plan|proposal|agreement|list|item list|price list|drawing|layout|meeting|board meeting|kick-off meeting|review meeting|progress meeting|site meeting|delivery|payment|final payment|budget|project|lab|laboratory|library|workshop|room|meeting room|roof|building|generator|server|network|policy|form|file|presentation|draft|tender|bill|receipt|risk register|site visit|purchase order|purchase request|comparative statement|change request|change-over|user manual|warranty|inspection|handover|installation|training|design|survey|lift|printer|projector|machine|system|new system|website|portal|dashboard|agenda|completion certificate|floor plan|cost table|bill of quantities|delivery date|start date|finish date|order|release|approval|answer|decision|audit|budget request|exam hall|main gate|car park|server room|site";
const ADJ = "new|second|short|quick|formal|written|fresh|proper|clear|detailed|better|different|temporary|small|large";
const THE_ADJ = "final|updated|revised|latest|old|next|last|first|current|main|original|missing|open|remaining|late|existing|annual|signed";
const PLURALS = "items|documents|quotations|chairs|desks|tables|printers|laptops|computer(?:s)|tiles|lights|windows|doors|cables|cameras|students|patients|doctors|teachers|tutors|people|goods|works|invoices|payments|drawings|letters|files|reports|suppliers|vendors|contractors|managers|rooms|labs|projects|risks|tasks|orders|deliveries|panels|switches|monitors|machines|tools|materials|samples|prices|costs|results|figures|details|dates|teams|members|users|toilets|beds|shelves|lockers|racks|pumps|units|servers|licences|permits|approvals|comments|changes|repairs|walls|floors|stairs|lifts|sockets|boards|screens|projectors|speakers|seats";
const VERB_THE = "ask|call|email|remind|contact|tell|inform|pay|visit|meet|chase|send|get|prepare|submit|check|review|sign|update|finalise|issue|upload|share|collect|approve|complete|finish|close|open|draft|write|book|arrange|schedule|confirm|print|scan|inspect|clean|repair|fix|replace|install|test|move|cancel|renew|extend|obtain|request|receive|received|read|attach|circulate|discuss|present|change|correct|clear|finalize|verify|order|buy|start|plan|brief|train|help|support|with|need|needs|want|have|has";
const UNCOUNTED = /^(?:training|approval|delivery|payment|installation|handover)$/;
const IRREGULAR = { send: ["sent", "sent"], get: ["got", "got"], come: ["came", "come"], give: ["gave", "given"], go: ["went", "gone"], do: ["did", "done"], make: ["made", "made"], take: ["took", "taken"], write: ["wrote", "written"], pay: ["paid", "paid"], buy: ["bought", "bought"], bring: ["brought", "brought"],
  begin: ["began", "begun"], build: ["built", "built"], choose: ["chose", "chosen"], find: ["found", "found"], hold: ["held", "held"], keep: ["kept", "kept"], leave: ["left", "left"], meet: ["met", "met"], say: ["said", "said"], see: ["saw", "seen"], sell: ["sold", "sold"], spend: ["spent", "spent"], tell: ["told", "told"], think: ["thought", "thought"], have: ["had", "had"], break: ["broke", "broken"] };
const REGULAR = "finish receive start complete deliver arrive approve sign answer reply submit confirm agree install repair replace fix order check review update order request release inspect collect prepare finalise issue share upload clean test move cancel close open plan pass call ask need want visit promise reject return ship load paint connect train hire raise record report save reduce improve achieve launch hand schedule book arrange attach add change remove correct verify measure settle clear follow discuss present inform contact remind".split(" ");
const pastOf = (v) => (/e$/.test(v) ? v + "d" : /[^aeiou]y$/.test(v) ? v.slice(0, -1) + "ied" : /^(ship|plan|submit)$/.test(v) ? v + v.slice(-1) + "ed" : v + "ed");
const BASE = new Map(), PART = new Map();
for (const v of REGULAR) { BASE.set(pastOf(v), v); PART.set(v, pastOf(v)); }
for (const [v, [p, pp]] of Object.entries(IRREGULAR)) { BASE.set(p, v); if (!BASE.has(pp)) BASE.set(pp, v); PART.set(v, pp); if (p !== pp) PART.set(p, pp); }
const PAST_WORDS = [...BASE.keys()].filter((w) => w !== "come").join("|"), BASE_WORDS = [...PART.keys()].filter((w) => !BASE.has(w) || PART.get(w) !== w).join("|");
const third = (v) => (v === "have" ? "has" : v === "do" ? "does" : v === "go" ? "goes" : /(?:s|sh|ch|x|z)$/.test(v) ? v + "es" : /[^aeiou]y$/.test(v) ? v.slice(0, -1) + "ies" : v + "s");
const SINGULAR_S = /^(?:news|series|basis|analysis|status|process|access|bus|campus|class|glass|address|progress|business|success|gas|canvas|lens|bonus|consensus|virus|focus|boss|mass|loss|pass|this|apparatus|census|fortress|mattress|compass|wireless)$/;
const VOWEL = /^(?!(?:uni|use|usu|euro?|one\b|once|u[sk]\b|ups\b))[aeiou]|^(?:hour|honest|honou?r|heir|mri|mou\b|hr\b|sms|rfp|rfq|x-ray|fm\b|hdmi|nda\b|led\b|lcd\b|sla\b)/i;
const ACRONYMS = "PMO|SAP|ICU|CCTV|UPS|ERP|BOQ|HVAC|LED|LCD|USB|PDF|CEO|CFO|HR|VAT|KPI|SLA|RFP|RFQ|FAQ|PPE|MRI|USD|EUR|GBP|PKR|AED|SAR|INR|AV|AC|QR|NDA|HDMI|BMS|TV|PC|PCs";

// ── keeping what must not change ──
/** Hides codes, addresses, quotations and names behind one sign each, so that no rule can touch them. */
function hide(text, names) {
  const kept = [], put = (s) => { kept.push(s); return String.fromCharCode(0xe000 + kept.length - 1); };
  let t = text.replace(/\bhttps?:\/\/\S+|\bwww\.\S+|\b[\w.+-]+@[\w-]+\.[\w.]+\b/g, put)
    .replace(/\b([a-z]{2})\.(\d{6}-\d{2})\b/gi, (_, a, b) => put(`${a.toUpperCase()}.${b}`))
    .replace(/[“"]([^“”"\n]{1,200})[”"]/g, (m) => put(m));
  for (const [re, name] of names) t = t.replace(re, (m, before) => before + put(name));
  return { t, show: (s) => s.replace(/[\uE000-\uF8FF]/g, (c) => kept[c.charCodeAt(0) - 0xe000] ?? c), kept };
}
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Names of the data as patterns: whole names in any spelling of capitals, and single first or last names of people and sites. */
export function namePatterns({ full = [], single = [] }) {
  const out = [];
  for (const n of [...new Set(full)].filter((x) => x && /\s/.test(x)).sort((a, b) => b.length - a.length)) out.push([new RegExp(`(^|[^\\p{L}\\p{N}])${escape(n).replace(/\\?\s+/g, "\\s+")}(?![\\p{L}\\p{N}])`, "giu"), n]);
  for (const n of new Set(single)) if (n && n.length > 2 && !VOCABULARY.has(n.toLowerCase()) && !/^(?:hall|page|may|grace|mark|bill|will|rose|field|wood|hill|stone|office|central)$/i.test(n)) out.push([new RegExp(`(^|[^\\p{L}\\p{N}])${escape(n)}(?![\\p{L}\\p{N}])`, "giu"), n]);
  return out;
}

// ── words ──
/** The word meant by a mistyped one; the same word when it is right, a name, or could be several. */
function spell(word) {
  const w = word.toLowerCase();
  if (SPELLING[w]) return like(word, SPELLING[w]);
  if (w.length < 6 || VOCABULARY.has(w) || REAL.has(w) || /^\p{Lu}/u.test(word) || VOCABULARY.has(w.replace(/(?:e?s|ed|ing|ly|er|'s)$/, "")) || VOCABULARY.has(w.replace(/(?:ed|ing|er)$/, "e"))) return word;
  let best = "", tie = false, far = 9;
  for (const k of VOCABULARY) {
    if (k[0] !== w[0] || k.length < 6 || Math.abs(k.length - w.length) > 1) continue;
    const d = distance(w, k);
    if (d > 1 && !(d === 2 && k.length >= 10)) continue;
    if (d < far) { best = k; far = d; tie = false; } else if (d === far) tie = true;
  }
  return best && !tie ? best : word;
}
function words(t) {
  t = t.replace(/\bw\/o\b/gi, "without").replace(/\bw\/(?=\s|\w)/gi, "with ").replace(/\bb\/c\b/gi, "because").replace(/\s&\s/g, " and ").replace(/\+(?=\s)/g, "and").replace(/\bwi[- ]?fi\b/gi, "Wi-Fi").replace(/\be-?mail\b/g, "email").replace(/\bfollowup\b/gi, "follow-up");
  t = t.replace(/[\p{L}][\p{L}'’]*/gu, (w, i, all) => {
    const low = w.toLowerCase().replace(/’/g, "'"), next = all.slice(i + w.length);
    if (low === "it" && /^\s+(?:department|team|manager|office|support|staff|head|room|equipment|services|budget)\b/i.test(next)) return "IT";
    if (/^(?:pr|po|pcr|boq)s?$/.test(low) && /^(?:pr|po)s?$/.test(low) && !/\b(?:raise|the|a|new|pending|clear|this|that|for|our|open|purchase|sap|and|of|to|approve|release|check|submit)\s*$/i.test(all.slice(0, i)) && !/^\s*#?\d/.test(next) && i > 0) return w;
    if (/^(?:pr|po|pcr|boq)s?$/.test(low)) return low.replace(/^(\w+?)(s?)$/, (_, a, s) => a.toUpperCase() + s);
    if (new RegExp(`^(?:${ACRONYMS})$`, "i").test(low) && w === low && !(low === "ups" && /\bfollow\s*$/i.test(all.slice(0, i)))) return low.toUpperCase();
    if (SHORT_FORMS[low] !== undefined && !(low === "ill" && !/^\s+(?:be|send|call|check|do|ask|go|come|get|see|let|try)\b/i.test(next)) && !(low === "r" && !/^\s+(?:you|we|they|the)\b/i.test(next) && !/\b(?:we|they|you)\s*$/i.test(all.slice(0, i)))) return like(w, SHORT_FORMS[low]);
    return spell(w);
  });
  return t.replace(/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|april|june|july|august|september|october|november|december|english|urdu|arabic|ramadan|christmas|easter|excel)\b/g, cap)
    .replace(/\b(\d{1,2}(?:st|nd|rd|th)?(?: of)? )(march|may)\b/g, (_, a, m) => a + cap(m)).replace(/\b((?:in|by|until|since|from|of|end of|early|late|mid|before|after|to) )(march|may)\b(?= \d|[.,;]|$)/g, (_, a, m) => a + cap(m)).replace(/\bi\b(?!\.\w)/g, "I")
    .replace(/\b(\d{1,2}(?::\d\d)?) (am|pm)\b/gi, (_, a, b) => `${a} ${b.toLowerCase()}`);
}

// ── grammar ──
const DET = "the|a|an|this|that|these|those|my|our|your|his|her|its|their|each|every|any|some|no|all|both|new|another";
function grammar(t, { title, articles = true } = {}) {
  const r = (re, to) => { t = t.replace(re, to); };
  r(/\b(the|a|an|to|is|are|and|of|in|for|with|we|it|on|at|has|have|be|will|that|this|by)(\s+)\1\b/gi, "$1");
  // small words mixed up
  r(/\b(more|less|better|rather|other|faster|cheaper|later|earlier|sooner|higher|lower|larger|smaller|bigger|older|newer|worse|longer|shorter|easier) then\b/gi, "$1 than");
  r(/\b(could|should|would|must|might) of\b/gi, "$1 have");
  r(/\bthere (approval|budget|team|office|answer|reply|comments?|feedback|site|plans?|proposals?|input|signatures?|consent|views|needs|own|side|manager|prices?|quotations?|staff|work|support|help|offer|invoice|system)\b/gi, (m, a) => like(m, `their ${a}`));
  r(/\btheir (is|are|was|were|will|has|have)\b/gi, (m, a) => like(m, `there ${a}`));
  r(/\bits (ready|done|finished|late|delayed|not|a|the|now|still|been|important|urgent|possible|clear|time|too|very|already|in|on|under|over|complete|broken|expected|needed|good|better)\b/gi, (m, a) => like(m, a === "been" ? `it has been` : `it is ${a}`));
  r(/\bit's (budget|own|cost|price|size|design|finish|start|supplier|manager|team|warranty|delivery|users|schedule|plan)\b/gi, "its $1");
  r(/\byour (welcome|right|late|sure|not|going|able)\b/gi, "you are $1");
  r(/\b(a) lots of\b/gi, "a lot of"); r(/\b(saved|have|has|had|need|took|spent|lost|is|are|with|got|made|there is|there are) lot of\b/gi, "$1 a lot of"); r(/^lot of\b/i, "A lot of"); r(/\balot\b/gi, "a lot");
  // words that have no plural, and South Asian office English
  r(/\b(information|equipment|furniture|advice|feedback|staff|luggage|software|hardware|machinery|progress|evidence|homework|training|knowledge)s\b/gi, "$1");
  r(/\bdiscuss(ed|ing)? about\b/gi, "discuss$1"); r(/\brevert(ed)?(?: back)?(?= (?:to|on|with|by|at|asap|as|soon|before)|[.,]|$)/gi, (_, e) => (e ? "replied" : "reply")); r(/\breturn back\b/gi, "return"); r(/\brepeat again\b/gi, "repeat");
  r(/\b(?:please |kindly )*do the needful\b/gi, "please arrange this"); r(/\bat the earliest\b(?! \d)/gi, "as soon as possible"); r(/\bprepone(d)?\b/gi, "bring$1 forward".replace("$1", "")); r(/\bout of station\b/gi, "away"); r(/\bgood name\b/gi, "name");
  r(/\b(?:in )?regarding to\b/gi, "regarding"); r(/\b(?:in|with) regards? to\b/gi, "regarding"); r(/\breason is because\b/gi, "reason is that"); r(/\bcomprises? of\b/gi, "consists of"); r(/\bmore (better|faster|cheaper|easier|bigger|smaller|cleaner|higher|lower)\b/gi, "$1"); r(/\bmost (best|biggest|cheapest|fastest)\b/gi, "$1");
  r(/\b(at|in) site\b(?! \w*(?:meeting|visit|office|team))/gi, "on site"); r(/\bmarried with\b/gi, "married to"); r(/\bexplain me\b/gi, "explain to me"); r(/\bdepends of\b/gi, "depends on"); r(/\bwait (the|for the) (?=\w)/gi, "wait for the "); r(/\blisten the\b/gi, "listen to the"); r(/\binform to\b/gi, "inform"); r(/\bcontact (?:with|to)\b/gi, "contact"); r(/\b(call|visit|meet|ask) to (?=the|them|him|her|supplier|vendor|contractor|\p{Lu})/gu, "$1 ");
  // time
  r(/\b((?:is|are|was|were|has been|have been|am|been)?\s*(?:\w+ing|pending|open|late|broken|closed|delayed|out of order))\s+(?:since|from)(?: the)?(?: last)? (\d+|two|three|four|five|six|several|many|a few) (days?|weeks?|months?|years?|hours?)\b/gi, "$1 for $2 $3");
  r(/\b(\p{L}+) (?:is|are) (pending|waiting|open|late|broken|delayed|closed|out of order) for (\d+|two|three|four|five|six|several|many|a few) (days?|weeks?|months?|years?)\b/gu, (m, a, b, c, d) => `${a} ${/s$/.test(a) && !SINGULAR_S.test(a.toLowerCase()) ? "have" : "has"} been ${b} for ${c} ${d}`);
  r(/\b([2-9]|[1-9]\d+|two|three|four|five|six|seven|eight|nine|ten) (day|week|month|year|hour|minute|item|copy|unit|chair|desk|table|printer|laptop|computer|quotation|room|lab|project|set|person|time|call|visit|sample|camera|light|window|door)\b(?!-\w)(?! (?:old|long|plan|notice|review|period|warranty|contract|delay|meeting|gap|call|course|visit|report)\b)/gi, (m, n, u) => `${n} ${u === "person" ? "people" : u === "copy" ? "copies" : u + "s"}`);
  r(/\bin the (\d{1,2}(?:st|nd|rd|th)? (?:January|February|March|April|May|June|July|August|September|October|November|December))\b/g, "on the $1"); r(/\b(?:in|at) (Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/g, "on $1"); r(/\b(tomorrow|today|yesterday|on \p{Lu}\p{Ll}+day|\p{Lu}\p{Ll}+day) (\d{1,2}(?::\d\d)? ?(?:am|pm)|\d{1,2}:\d\d)\b/gu, "$1 at $2");
  // verbs: who does it
  r(/\b(did not|does not|do not|didn't|doesn't|don't|did|to|will|would|can|could|should|must|cannot|can not|may)( also| still| already)? (\p{Ll}+)\b/gu, (m, aux, mid = "", v) => { const b = BASE.get(v); return b && b !== v && !(aux.toLowerCase() === "to" && /^(?:left|found|thought|open|fixed)$/.test(v)) && !/^(?:put|cut|set|read|cost|come)$/.test(v) && !(/^(?:did|to|will|would|can|could|should|must|may|cannot)$/i.test(aux) && !["to", "did", "cannot"].includes(aux.toLowerCase()) && !IRREGULAR[b]) ? `${aux}${mid} ${b}` : m; });
  r(new RegExp(`\\b(has|have|had|having)( not| already| just| now| also| still not| never)? (${BASE_WORDS})\\b(?! (?:to|of|for the)\\b)`, "gi"), (m, h, mid = "", v) => (/^(?:need|want|plan|order|call|test|change|report|review|request|answer|start|finish|visit|record|issue|share|book|move|load|return|release|update|ask|check|close|open|clean|clear|have|do|find|hold|keep|leave|see|fix|repair|pass|paint|train|ship|cancel|schedule|add|present|contact|launch|hand)$/i.test(v) && !mid ? m : `${h}${mid} ${PART.get(v.toLowerCase()) || v}`));
  r(new RegExp(`\\b(to be|be|been|being|is|are|was|were|get|gets|got) (?:not )?(${"finish|receive|complete|deliver|approve|submit|confirm|install|replace|inspect|prepare|finalise|verify|remove|repair|sign|pay|fix|clean|send|write|build|collect|arrange|achieve|reduce|improve|reject|connect|settle"})\\b`, "gi"), (m, b, v) => m.slice(0, m.length - v.length) + (PART.get(v.toLowerCase()) || v));
  r(/\b(has|have) been (arrived|come|gone|happened|occurred)\b/gi, "$1 $2"); r(/\b(he|she|it|we|they|you|i|who|team|staff|everyone|supplier|vendor|contractor|manager) (?:is|are) been\b/gi, (m, a) => `${a} ${/^(?:we|they|you|i)$/i.test(a) ? "have" : "has"} been`);
  r(/\b(team|we|they|i|he|she|staff|supplier|vendor|contractor|everyone|everybody|manager|committee) (done|seen|gone|taken|given|written)\b(?! by)/gi, (m, a, v) => `${a} ${{ done: "did", seen: "saw", gone: "went", taken: "took", given: "gave", written: "wrote" }[v.toLowerCase()]}`);
  r(new RegExp(`(^|[^\\p{L}])((?:he|she|it|everyone|everybody|nobody|(?:the|our|this|that|their|your|one|each|every) (?:${PEOPLE}|${THINGS}|team|company|staff member))) (still |also |now |already |always |never )?(have|do|need|want|say|ask|come|deliver|make|take|work|start|finish|look|seem|require|expect|go|give|know|send|cost|include|cover|stand|depend|remain)\\b(?! (?:manager|plan|order|request|of|register|list)\\b)`, "giu"), (m, a, who, adv = "", v, i) => (/\b(?:did|does|do|will|would|can|could|should|must|may|might|let|lets|make|makes|help|to|of|that|see|have|has|had|and|or|with|for|from|by|about|before|after|if|ask|asked|tell|told|remind|want|wants)\s*$/i.test(t.slice(0, i + a.length)) && !/\b(?:if|before|after|that|and)\s*$/i.test(t.slice(0, i + a.length)) ? m : `${a}${who} ${adv}${third(v.toLowerCase())}`));
  r(/\b(he|she|it|this|that|everyone|supplier|vendor|contractor|manager|team|committee) (don't|do not)\b/gi, "$1 does not"); r(/\b(we|they|you) (was)\b/gi, "$1 were"); r(/\b(we|they|you|i) (has)\b/gi, "$1 have"); r(/\b(we|they|you) is\b/gi, "$1 are"); r(/\bI (is|are)\b/g, "I am"); r(/\b(he|she|it) (are|have|were)\b/gi, (_, a, v) => `${a} ${{ are: "is", have: "has", were: "was" }[v.toLowerCase()]}`);
  const many = (w) => /s$/.test(w) && !/(?:ss|us|is|ics)$/.test(w) && !SINGULAR_S.test(w) && w.length > 3;
  r(/\b(the|these|those|all|some|many|our|their|both|several|few|two|three|four|five|six|seven|eight|nine|ten|\d+)( \p{Ll}+)? (\p{Ll}+) (is|was|has|does)\b(?!')/gu, (m, d, a = "", w, v, i) => ((many(w) || /^(?:people|goods)$/.test(w)) && !/\bof $/.test(t.slice(Math.max(0, i - 3), i)) && !/ of$/.test(a) && d !== "1" && !(a && /^ (?:of|in|for|with|to)$/.test(a)) ? `${d}${a} ${w} ${{ is: "are", was: "were", has: "have", does: "do" }[v]}` : m));
  r(new RegExp(`(^|[.!?] )(${PLURALS}) (is|was|has|does)\\b`, "gi"), (m, a, w, v) => `${a}${w} ${{ is: "are", was: "were", has: "have", does: "do" }[v.toLowerCase()]}`);
  r(/\bthere (is|was|has been) ((?:\d*[2-9]|\d+\d|two|three|four|five|six|seven|eight|nine|ten|many|several|some|a few|no) (?:\p{Ll}+ )?\p{Ll}+s)\b/giu, (_, v, w) => `there ${{ is: "are", was: "were", "has been": "have been" }[v.toLowerCase()]} ${w}`);
  r(new RegExp(`\\b(this) (${PLURALS})\\b`, "gi"), (m, a, w) => (w.toLowerCase() === "works" ? m : `${like(a, "these")} ${w}`));
  r(new RegExp(`\\b(${PEOPLE}|printer|system|machine|roof|lift|generator|server|projector|site|room|lab|work|delivery|payment|invoice|report|order) (not|still|already|still not) (working|answering|responding|replying|coming|delivering|finished|ready|done|complete|paid|approved|signed|received|broken|leaking|waiting|missing|open|here|clean|available|cooperating|listening)\\b`, "gi"), "$1 is $2 $3");
  // articles: "ask supplier for new date" → "ask the supplier for a new date"
  if (articles) {
    const thing = `${PEOPLE}|${THINGS}`, one = (_, a, adj, n) => `${a} ${VOWEL.test(adj || n) ? "an" : "a"} ${adj ? adj + " " : ""}${n}`;
    r(new RegExp(`\\b(${VERB_THE}|for|from|about|to|of|is|as|by|on|in|at|before|after|until) (${ADJ}) (${thing}|date|price|offer|time|solution|idea|place|office|plan|version|team|company|cable|door|lock|fan|chair|table|desk|camera|laptop|computer|tv|board)\\b(?!s| \\p{Ll}+s\\b)`, "giu"), one);
    r(new RegExp(`\\b(${VERB_THE}) (?:(${THE_ADJ}) )?(${thing})\\b(?!s|-)(?! (?:\\p{Ll}+s|and|or|management|planning)\\b(?!\\s*is))`, "giu"), (m, a, adj, n) => (/^(?:with|need|needs|want|have|has)$/i.test(a) && UNCOUNTED.test(n) ? m : /^(?:need|needs|want|have|has)$/i.test(a) && !adj ? `${a} ${VOWEL.test(n) ? "an" : "a"} ${n}` : `${a} the ${adj ? adj + " " : ""}${n}`));
    r(new RegExp(`\\b(with|from|to|for|about|of|by|after|before|until|during|at|in|on|against) (?:(${THE_ADJ}) )?(${thing}|exam period|weekend|term|semester|summer break|end|users|ground floor|first floor|second floor|third floor|basement|university|staff)\\b(?!s|-)(?! (?:\\p{Ll}+s)\\b)`, "giu"), (m, a, adj, n, i) => (UNCOUNTED.test(n) && !adj || (/^(?:site|budget|order|training|plan|schedule|contract|file|staff|draft|design)$/i.test(n) && /^(?:on|in|by|at|for|to|of)$/i.test(a) && !adj) || /^(?:answer|call|report|order|plan|draft|design|test|form|file|book|list|release|start|update|repair|clean|train|inspect|present|visit|install|request|finish|close|open)$/i.test(n) && /^to$/i.test(a) ? m : `${a} the ${adj ? adj + " " : ""}${n}`));
    if (!title) r(new RegExp(`(^|[.!?] )(${PEOPLE}|${THINGS}) (is|was|has|have|will|needs|wants|says|said|did|does|can|cannot|sent|asked|confirmed|promised|delivered|finished|came|called|must|should|arrives|arrived|starts|started|looks)\\b`, "gi"), (_, a, n, v) => `${a}The ${n[0].toLowerCase() + n.slice(1)} ${v}`);
    r(/(^|[.!?,] |\band |\bbut )(?:the )?(old|new|other|first|second|last) one\b/gi, (m, a, x) => `${a}${a && !/[.!?] $/.test(a) ? "the" : "The"} ${x} one`);
  }
  r(/\ba(n)? (\p{L}[\p{L}-]*)/giu, (m, n, w, i) => (/[\p{L}\p{N}.'’]/u.test(t[i - 1] || " ") ? m : `${m[0]}${VOWEL.test(w) ? "n" : ""} ${w}`));
  return t;
}

// ── sentences ──
const JOIN = /\b(?:and|but|because|that|if|when|so|as|which|who|what|until|after|before|while|than|where|or|how|why|since|although|though|unless|whether|think|thinks|hope|know|believe|sure|said|says|told|confirm|confirmed|to|for|with|from|by|of|the|a|not|everything|everyone|all|anything|something|person|time|day|way|items?|things?|works?|date|price|budget|reason)\s*$/i;
/** Cuts a breathless line into sentences: "not answering i called 3 times" → "not answering. I called 3 times". */
function breathe(t) {
  return t.replace(/ (I|we|they|he|she) (called|sent|asked|need|will|have|had|want|told|checked|spoke|visited|must|should|can|cannot|are|were|was|is|has|did|got|received|found|paid|made|waited|tried)\b/g, (m, who, v, i) => {
    const before = t.slice(0, i), s = before.split(/[.!?;:,]/).pop().trim();
    return s.split(/\s+/).length < 3 || JOIN.test(before) || /^(?:if|when|because|as|after|before|while|although|since|until)\b/i.test(s) ? m : `. ${cap(who)} ${v}`;
  }).replace(/ (please|kindly) (\p{Ll}+)/gu, (m, _, v, i) => { const s = t.slice(0, i).split(/[.!?;:,]/).pop().trim(); return s.split(/\s+/).length < 4 || JOIN.test(t.slice(0, i)) || /\b(?:can|could|will|would) (?:you|we)$/i.test(s) ? m : `. Please ${v}`; })
    .replace(/(\S) (need (?:a |an |the |new |to |more )\p{Ll})/gu, (m, a, b, i) => { const s = t.slice(0, i + 1).split(/[.!?;:,]/).pop().trim(); return s.split(/\s+/).length < 4 || /\b(?:we|i|they|you|will|do|does|not|may|might|that|who|which|the|also|still|and|or|\w+s)$/i.test(s) ? m : `${a}. We ${b}`; });
}
const sentences = (t, end = /([.!?])\s+/g) => t.replace(end, "$1\u0001").split("\u0001");
/** ", it is …" between two full sentences becomes a full stop. */
const splice = (t) => t.replace(/([^.!?]*?), (?=(it|they|this|that|he|she|we|I|the \p{Ll}+|the old one|the new one) (is|are|was|were|has|have|will|can|cannot|need|needs|does|do|did|gives?|makes?|comes?|came|takes?|costs?)\b)/gu, (m, before, who) => {
  const s = before.trim().replace(/^[\s\S]*[.!?]\s/, "");
  return /^(?:if|when|because|as|after|before|while|although|since|until|once|unless|in|on|at|by|with|for|to|from|during|where|whenever|so|then|first|however|therefore|today|tomorrow|yesterday|last|next|this|at the moment|unfortunately)\b/i.test(s) || s.split(/\s+/).length < 3 ? m : `${before}. `;
});
function finish(t, field, lone) {
  t = t.replace(/\s+([,.;:!?])/g, "$1").replace(/([,;:])(?=[\p{L}\uE000-\uF8FF])/gu, "$1 ").replace(/([.!?])(?=\p{Lu}\p{Ll})/gu, "$1 ").replace(/[!]+(?=\s|$)/g, ".").replace(/\?[?.!]*/g, "?").replace(/\.{2,}/g, ".").replace(/,{2,}/g, ",").replace(/ {2,}/g, " ").replace(/\s+-\s+(?=\S)/g, " - ").replace(/([,;:])\./g, ".").trim();
  if (field === "title") return cap(t.replace(/[.,;:\s]+$/, ""));
  // but, so and "and we": a comma between two full sentences
  t = t.replace(/(\S+ \S+ \S+(?: \S+)*?[^,;:.!?]) (but|so) (?=(?:the|we|it|they|he|she|I|this|that|there|no|our|you|\p{Lu}|\d)\b)/gu, "$1, $2 ").replace(/((?:\S+ ){4,}\S*[^,;:.!?]) and (?=(?:we|it|they|he|she|I|there|everyone|everybody) (?:\p{L}+))/gu, "$1, and ");
  t = t.replace(/(^|[.!?] )(\S)/g, (_, a, c) => a + c.toUpperCase());
  t = sentences(t, /([.!?])\s+(?=\p{Lu}|[\uE000-\uF8FF])/gu).map((s) => (/^(?:what|when|where|who|why|how|which)\b.*\b(?:is|are|was|were|do|does|did|can|will|should|has|have|much|many|long)\b|^(?:is|are|can|could|will|would|do|does|did|has|should|shall) (?:the|we|you|i|it|they|he|she|this|that|there|our|your|anyone|anybody|everyone)\b/i.test(s) && !/^(?:when|where|what|which|who|how) .*, /i.test(s) && !/\b(?:tell|ask|check|know)\b/i.test(s.split(" ")[0]) ? s.replace(/\.?$/, (x, i) => (s.endsWith("?") ? "" : "?")) : s)).join(" ");
  return /[.!?:;…)]$/.test(t) || (lone && t.split(/\s+/).length < 3) ? t : t + ".";
}

// ── wordy phrases ──
const PLAIN = [[/\bin order to\b/gi, "to"], [/\b(?:due to|because of|in view of|owing to) the fact that\b/gi, "because"], [/\bat (?:this|the present) (?:point|moment) in time\b/gi, "now"], [/\bin the event that\b/gi, "if"], [/\ba (?:large|great) number of\b/gi, "many"], [/\b(?:has|have) the ability to\b/gi, "can"], [/\b(?:is|are) able to\b/gi, "can"],
  [/\bfor the purpose of\b/gi, "for"], [/\b(?:with|in) (?:regard|respect|reference) to\b/gi, "about"], [/\bprior to\b/gi, "before"], [/\bsubsequent to\b/gi, "after"], [/\butili[sz]e(d|s)?\b/gi, "use$1"], [/\bin spite of the fact that\b/gi, "although"], [/\beach and every\b/gi, "every"], [/\bvery unique\b/gi, "unique"], [/\bplease kindly\b|\bkindly please\b|\bkindly\b/gi, "please"],
  [/\b(?:basically|actually|literally|honestly|obviously),? /gi, ""], [/\b(?:kind|sort) of (?=\p{Ll})/giu, ""], [/\bmake a decision (?:on|about)\b/gi, "decide on"], [/\bmake a decision\b/gi, "decide"], [/\btake into consideration\b/gi, "consider"], [/\bcarry out (?:an?|the) (inspection|review|test|survey|audit) of\b/gi, (_, x) => ({ inspection: "inspect", review: "review", test: "test", survey: "survey", audit: "audit" }[x.toLowerCase()])],
  [/\bas per (?=our|the|your|my)/gi, "according to "], [/\bon a (daily|weekly|monthly|yearly) basis\b/gi, (_, x) => ({ daily: "every day", weekly: "every week", monthly: "every month", yearly: "every year" }[x.toLowerCase()])], [/\bin the near future\b/gi, "soon"], [/\bthe majority of\b/gi, "most of"], [/\bhas been able to\b/gi, "could"], [/\bplease be informed that\b|\bplease note that\b|\bthis is to inform you that\b|\bi am writing to (?:inform|tell) you that\b/gi, ""],
  [/\buntil such time as\b/gi, "until"], [/\bfirst of all\b/gi, "first"], [/\bat all times\b/gi, "always"], [/\bend result\b/gi, "result"], [/\bfuture plans\b/gi, "plans"], [/\bpast experience\b/gi, "experience"], [/\bclose proximity to\b/gi, "near"], [/\bthe reason (?:why )?is that\b/gi, "because"], [/\bsaved a lot of money\b/gi, "saved a good part of the budget"], [/\bright now\b/gi, "now"]];
const FORMAL = [[/\bask (the [\p{Ll} -]+?|\p{Lu}\p{Ll}+|[\uE000-\uF8FF]|them|him|her) for (.+?)(?=$|[.,;?]| (?:by|before|on|until|as soon|this|next|tomorrow|today)\b)/gu, "request $2 from $1"], [/\basked (the [\p{Ll} -]+?|\p{Lu}\p{Ll}+|[\uE000-\uF8FF]|them|him|her) for (.+?)(?=$|[.,;?]| (?:by|before|on|until|as soon|this|next|yesterday|today)\b)/gu, "requested $2 from $1"],
  [/\bask (?=the [\p{Ll} ]+ (?:to|whether|if|when|why|how)\b|\p{Lu}\p{Ll}+ (?:to|whether|if|when)\b|[\uE000-\uF8FF] (?:to|whether|if|when)\b)/gu, "request "], [/\bget (?=(?:the |a |an |three |two |\d+ |new )?(?:\p{Ll}+ )?(?:quotations?|approvals?|permissions?|signatures?|permits?|prices?|offers?|consent|feedback|confirmation|answers?|reports?|details)\b)/gu, "obtain "], [/\bgot (?=the |a |an |approval|permission)/g, "obtained "], [/\bbuy\b/g, "purchase"], [/\bbought\b/g, "purchased"], [/\bcall\b(?= the| them| him| her| \p{Lu}| [\uE000-\uF8FF])/gu, "contact"], [/\bcalled\b(?= the| them| him| her| \p{Lu}| \d)/gu, "contacted"], [/\bphone\b(?= the)/g, "contact"], [/\bI contacted (\d+) times\b/g, "I have attempted to reach them $1 times"],
  [/\bchase (?:up )?/g, "follow up with "], [/\btell\b/g, "inform"], [/\btold\b/g, "informed"], [/\bneeds? to be (?=\p{Ll}+ed\b)/gu, "must be "], [/\bneeds\b(?! to)/g, "requires"], [/\bneed\b(?= (?:a|an|the|new|more|\d+)\b)/g, "require"], [/\bfix\b/g, "repair"], [/\bfixed\b(?! for)/g, "repaired"], [/\bbroken\b/g, "out of order"], [/\bcheck\b(?! list|list)/g, "verify"], [/\blook into\b/g, "examine"], [/\bfind out\b/g, "establish"], [/\bsort out\b/g, "resolve"], [/\bdeal with\b/g, "address"], [/\bhelp\b(?= (?:the|us|them|with|\p{Lu}))/gu, "assist"], [/\bmake sure\b/g, "ensure"], [/\bset up\b/g, "establish"], [/\bgive\b(?= (?:the|us|them|a)\b)/g, "provide"],
  [/\ba lot of\b/g, "a considerable amount of"], [/\bbig\b/g, "significant"], [/\bthanks\b/gi, "thank you"], [/\b(as )?soon\b(?! as)/g, (m, as) => (as ? m : "shortly")], [/\bso (?=(?:we|the|it|they|I)\b)/g, "therefore "], [/(^|[.!?] )But /g, "$1However, "], [/(^|[.!?] )Also,? /g, "$1In addition, "], [/(^|[.!?] )So,? /g, "$1Therefore, "], [/\bdoes not answer\b/g, "has not responded"], [/\bis not answering\b/g, "has not responded"], [/\bnot answering\b/g, "not responding"], [/\bgood job\b/g, "excellent work"], [/\bgreat job\b/g, "excellent work"], [/\bput off\b/g, "postponed"], [/\bright away\b/g, "immediately"], [/\bkids\b/g, "children"], [/\bstuff\b/g, "material"], [/\bokay\b|\bok\b/gi, "in order"], [/\bfinish\b(?= (?:the|it|this|all)\b)/g, "complete"], [/\bsend\b(?= (?:the|a|an|us)\b)/g, "submit"], [/\bstart\b(?= (?:the|with|work)\b)/g, "commence"], [/\bstill waiting for\b/g, "awaiting"], [/\bwaiting for\b/g, "awaiting"], [/\bis awaiting\b/g, "awaits"],
  [/\b(is|are|was|were|do|does|did|has|have|had|would|could|should|must)n['’]t\b/gi, "$1 not"], [/\bcan['’]t\b/gi, "cannot"], [/\bwon['’]t\b/gi, "will not"], [/\bI['’]m\b/g, "I am"], [/\b(we|they|you)['’]re\b/gi, "$1 are"], [/\b(it|that|there|he|she|what)['’]s\b(?= (?:a|the|not|\p{Ll}+ing|\p{Ll}+ed|very|too|now|still|ready|late|clear))/giu, "$1 is"], [/\b(I|we|they|you)['’]ve\b/gi, "$1 have"], [/\b(I|we|they|you|he|she|it)['’]ll\b/gi, "$1 will"]];
const FRIENDLY = [[/\bobtain\b/g, "get"], [/\bpurchase(d)?\b(?! (?:order|request|requisition))/g, (_, d) => (d ? "bought" : "buy")], [/\brequire(s)?\b/g, "need$1"], [/\bcommence\b/g, "start"], [/\bcommenced\b/g, "started"], [/\bassist\b/g, "help"], [/\binform\b/g, "tell"], [/\bensure\b/g, "make sure"], [/\bshortly\b/g, "soon"], [/\bverify\b/g, "check"], [/\bprior to\b/g, "before"], [/\badditional\b/g, "more"], [/\bapproximately\b/g, "about"], [/\bregarding\b/g, "about"], [/\bterminate\b/g, "end"], [/\battempt to\b/g, "try to"], [/\bawaiting\b/g, "waiting for"], [/\bconsiderable amount of\b/g, "lot of"], [/\bsubmit\b(?= the)/g, "send"], [/\bhowever,?\b/gi, (m) => like(m, "but")], [/\btherefore,?\b/gi, (m) => like(m, "so")], [/\bin addition,\b/gi, (m) => like(m, "also")], [/\brequest (.+?) from (the \p{Ll}+|\p{Lu}\p{Ll}+|[\uE000-\uF8FF])/gu, "ask $2 for $1"]];
const CUTS = [[/\b(?:I|we) would like to (?:ask|request) (?:you )?to\b/gi, "please"], [/(^|[.!?] )(?:I|we) (?:think|believe|feel)(?: that)? (\p{L})/giu, (_, a, c) => a + c.toUpperCase()], [/(^|[.!?] )It would be (?:good|nice|great|helpful|better) (?:to|if we could|if we can) (\p{L})/gu, (_, a, c) => a + c.toUpperCase()], [/(^|[.!?] )(?:As (?:discussed|you know|mentioned|agreed)(?: before| earlier| above)?,? )(\p{L})/gu, (_, a, c) => a + c.toUpperCase()],
  [/(^|[.!?] )(?:We|I|You) (?:need|have|must) to (\p{L})/gu, (_, a, c) => a + c.toUpperCase()], [/(^|[.!?] )(?:The purpose of this (?:task|note) is to|There is a need to|Make sure (?:to|that we)|Remember to|Try to|Do not forget to|Please make sure (?:to|that you)) (\p{L})/gu, (_, a, c) => a + c.toUpperCase()], [/(^|[.!?] )Please (\p{L})/gu, (_, a, c) => a + c.toUpperCase()], [/ as soon as possible\b/gi, " soon"], [/ at the latest\b/gi, ""],
  [/\b(?:very|really|quite|just|simply|currently|definitely|certainly|absolutely|extremely|highly|still|also) (?=\p{Ll})/gu, ""], [/, (?:so that|which means(?: that)?|as this|and this) [^.\d\uE000-\uF8FF]*(?=[.]|$)/g, ""], [/ (?:in a timely manner|if possible|when you have time|once again|as well|too|at your end|from our side|from your side|in this regard|for your information)(?=[.,]|$)/gi, ""], [/\bwith each other\b/gi, ""], [/\b(?:all of the|all the) (?=\p{Ll}+s\b)/gu, "all "], [/\bboth of the\b/gi, "both"], [/\bmore than one\b/gi, "several"], [/\bin the (?:meantime|meanwhile)\b/gi, "meanwhile"], [/\bthat (?:was|were|is|are) (?=\p{Ll}+ed (?:by|in|on|from)\b)/gu, ""], [/\bhas not responded\b/g, "is silent"], [/\bis not answering\b/g, "is silent"], [/\bdoes not answer (?:the phone|calls|our calls)\b/g, "cannot be reached"], [/ \([^)\d\uE000-\uF8FF]*\)/g, ""]];
const SOFT = /^(?:thank you|thanks|this is (?:very |really )?important|please note|hope|i hope|let me know|let us know|best regards|regards|note (?:what|the)|share a|confirm that|write down|compare (?:price|at least|the)|send the agenda|take photos|attach the|agree the day|check the amount|do it on|it (?:shows|gives|is a credit)|the (?:same approach|knowledge|way it)|everybody now)\b/i;

// ── more detail: what belongs to a task like this, never a new fact ──
const NEXT = [[/\bquotations?\b|\bprices?\b|\boffers?\b/i, "Compare the price, the delivery time and the warranty before one is chosen."], [/\b(?:invoice|payment|pay|bill)\b/i, "Check the amount against the order and the delivery before it is released."], [/\b(?:order|buy|purchase)\b/i, "Compare the price, the delivery time and the warranty first."],
  [/\b(?:meeting|meet|workshop|session|training)\b/i, "Send the agenda beforehand and the decisions afterwards."], [/\b(?:report|letter|slides?|presentation|draft|proposal|plan|statement)\b/i, "Share a first version for comments before it goes out."], [/\b(?:call|contact|email|remind|follow up|chase|ask|speak|talk|request|tell|inform)\b/i, "Note what was agreed and by when, so that the next step is clear."],
  [/\b(?:install|replace|repair|fix|paint|clean|move|change)\b/i, "Agree the day with the users first, and take a photo when it is done."], [/\b(?:visit|inspect|inspection|survey|site)\b/i, "Take photos and write down what is still open."], [/\b(?:review|check|verify|audit|test|go through)\b/i, "Write down every open point and who settles it."], [/\b(?:approve|approval|sign|decision|decide)\b/i, "Attach the papers that the decision needs."], [/\b(?:send|submit|share|upload|deliver|hand)\b/i, "Confirm that it has been received."],
  [/\b(?:update|enter|record|register|log)\b/i, "Do it on the day of the change, so that everybody works with the same figures."]];
const WHY = [[/\b(?:sav\w+|cheaper|cost|less|discount|budget)\b/i, "The same approach can be used for the next purchase."], [/\b(?:days?|weeks?|early|earlier|faster|quick\w*|time|ahead)\b/i, "It gives the teams more time for the work itself."], [/\b(?:train\w*|session|workshop|learn\w*|staff)\b/i, "The knowledge stays with the team."], [/\b(?:award|recogni\w+|thank\w*|praise\w*|prize)\b/i, "It is a credit to everybody who worked on it."], [/\b(?:system|portal|digital|online|automat\w+|dashboard|software)\b/i, "Everybody now works from the same information."], [/./, "The way it was done is worth repeating on the next project."]];

// ── one pass over a text ──
const eachLine = (text, f) => text.split("\n").map((l) => { const m = /^(\s*(?:[-*•]|\d+[.)])\s+)?(.*)$/.exec(l); return m[2].trim() ? (m[1] || "") + f(m[2].trim(), !!m[1]) : ""; }).join("\n");
/** SHOUTING becomes a sentence. */
const calm = (t) => { const w = t.match(/\p{L}{4,}/gu) || []; return w.length > 1 && w.filter((x) => x === x.toUpperCase()).length > w.length * 0.6 ? cap(t.toLowerCase()) : t; };
/** What is left after the rules: two sentences run together, a plural verb after "We", missing small words. */
const WHO = "we|I|he|she|it|they|the \\p{Ll}+|\\p{Lu}\\p{Ll}+|[\uE000-\uF8FF]";
function mend(t, before) {
  const past = /\b(?:finished|gave|took|got|was|were|had|bought|paid|completed|opened|saved)\b/i.test(before);
  return t
    .replace(new RegExp(`^((?:please )?(?:send|call|ask|check|order|submit|get|prepare|remind|pay|review|book|arrange|contact)\\b[^.!?]{8,}?), (${WHO}) (?=(?:only |have |has |had |are |is |did |do |does |still )?\\p{Ll})`, "giu"), (m, a, w) => (/^(?:the \p{Ll}+|\p{Lu}\p{Ll}+)$/u.test(w) && !/^the /.test(w) ? m : `${a}. ${cap(w)} `))
    .replace(/\b(yesterday|today|last week|this morning) (she|he|they|we|I|it) (said|told|asked|wants?|says?|will|promised|confirmed|needs?|has|have|is|are|was|were)\b/g, (_, a, w, v) => `${a}. ${cap(w)} ${v}`)
    .replace(/\b(We|They|You|I|we|they|you) (needs|wants|has|says|asks|does|sends|gets)\b/g, (_, w, v) => `${w} ${{ has: "have", does: "do" }[v] || v.slice(0, -1)}`)
    .replace(/\bit costs (?=[\p{Sc}\p{Lu}\d])/gu, (m) => (past ? "it cost " : m))
    .replace(/\b(send|give|gave|sent|got|get|need|needs|write) (reminder|discount|reply|answer|update|warning|receipt|quotation|copy)\b/gi, (_, v, n) => `${v} ${VOWEL.test(n) ? "an" : "a"} ${n}`)
    .replace(new RegExp(`\\b(because|that|and|but|if|when|to|from|by) (${PEOPLE}|agent)\\b(?!s|-)(?! (?:and|or)\\b)`, "gi"), (m, a, n) => (field0 === "title" ? m : `${a} the ${n}`));
}
let field0 = "note";
function base(text, field, opts = {}) { field0 = field; return tidy(mend(rules(text, field, opts), text), field); }
function rules(text, field, { names = [], plain = true, context } = {}) {
  const { t, show } = hide(text.replace(/\r/g, "").replace(/[ \t\u00a0]+/g, " ").replace(/[‘’]/g, "'"), names), title = field === "title", lines = t.split("\n").filter((l) => l.trim()).length;
  const done = eachLine(title ? t.replace(/\s*\n+\s*/g, " ") : t, (line, bullet) => {
    let s = words(calm(line));
    if (!title) s = splice(breathe(s));
    s = sentences(s).map((x) => grammar(x, { title })).join(" ");
    if (plain) for (const [re, to] of PLAIN) s = s.replace(re, to);
    if (title) s = s.replace(/^(?:please|pls|kindly) /i, "").replace(/^(?:we |i )?(?:need|have) to (?=\p{Ll})/iu, "").replace(/^(?:we |i )need (?=\p{Ll})/iu, context === "pending_pr" ? "" : "Get ");
    else s = s.replace(/^(?:need|needs) to (?=\p{Ll})/iu, "We need to ").replace(/(^|[.!?] )(?:need|needs) (?=(?:a|an|the|new|more|\d)\b)/gi, "$1We need ");
    s = finish(s, field, lines === 1 && field !== "details");
    return bullet && !title ? s.replace(/\.$/, (x) => (/[.!?].+\.$/.test(s) ? x : "")) : s;
  });
  return tidy(show(done), field);
}
/** A clean version of a text for the drafts: never an error, the same text when nothing needs mending. */
export function polish(text, { field = "note", names } = {}) { const s = String(text || "").trim(); if (!s) return ""; const out = base(s, field, { names }); return checkFacts(s, out).ok ? out : s; }

function styled(text, style, field, { names = [], context }) {
  const { t, show } = hide(text, names), title = field === "title";
  const over = (list) => eachLine(t, (l) => list.reduce((s, [re, to]) => s.replace(re, to), l));
  let out = t;
  if (style === "formal") out = over(FORMAL);
  if (style === "friendly") { out = over(FRIENDLY); if (!title && out === t && !/^(?:please|hello|hi|thank)/i.test(t)) out = /^(?:ask|send|call|check|get|prepare|review|submit|update|contact|confirm|share|book|arrange|order)\b/i.test(t) ? `Please ${t[0].toLowerCase()}${t.slice(1)}` : t; }
  if (style === "shorter") {
    out = eachLine(t, (l) => {
      let s = CUTS.reduce((x, [re, to]) => x.replace(re, to), l);
      const parts = sentences(s);
      if (parts.length > 1) { const keep = parts.filter((x) => /[\d\uE000-\uF8FF]/.test(x) || !SOFT.test(x)); s = (keep.length ? keep : parts.slice(0, 1)).join(" "); }
      if (title) s = s.replace(/ (?:the|a|an) (?=\S)/g, " ").replace(/ (?:please|soon)$/i, "");
      return s;
    });
  }
  if (style === "detail") {
    if (title) out = t; else {
      const more = context === "achievement" ? WHY : context === "pending_pr" ? [[/./, "Attach the comparative statement, and follow the request until it is released."]] : [...NEXT, [/./, "Note the result here when it is done, so that everybody sees where it stands."]];
      const add = more.find(([re, s]) => re.test(show(t)) && !t.includes(s))?.[1], had = more.some(([, s]) => t.includes(s));
      if (add && !had) out = `${t.replace(/([^.!?])$/, "$1.")}${/\n/.test(t) ? "\n" : " "}${add}`;
    }
  }
  return tidy(cap(show(eachLine(out, (l) => finish(l.replace(/ {2,}/g, " "), field, false).replace(/\ba(n)? (\p{L}[\p{L}-]*)/gu, (m, n, w) => `a${VOWEL.test(w) ? "n" : ""} ${w}`)))), field);
}

// ── what the person asks for in their own words ──
function follow(text, ask, field, opts) {
  const a = ask.trim().replace(/[.!]+$/, ""), low = a.toLowerCase(), sentence = (s) => base(s.trim(), field === "title" ? "title" : "note", opts);
  let m;
  if ((m = /^(?:please |can you |could you )*(?:change|replace|swap|turn)\s+["“']?(.+?)["”']?\s+(?:to|with|by|into|for)\s+["“']?(.+?)["”']?$/i.exec(a)) && text.toLowerCase().includes(m[1].toLowerCase())) return { text: text.replace(new RegExp(escape(m[1]), "gi"), m[2]), free: true };
  if ((m = /^(?:please |can you |could you )*(?:remove|delete|drop|leave out|take out|cut|without)\s+(?:the (?:part|bit|sentence|words?) (?:about|with|on)\s+)?["“']?(.+?)["”']?$/i.exec(a))) {
    const what = m[1].replace(/^the /i, ""), re = new RegExp(`\\b${escape(what)}\\b`, "i"), parts = sentences(text), rest = parts.filter((s) => !re.test(s));
    if (/^(?:please|exclamation marks?|full stops?|commas?)$/i.test(what)) return { text: cap(text.replace(/please /i, "")), free: true };
    if (rest.length && rest.length < parts.length) return { text: rest.join(" "), free: true };
    if (re.test(text)) return { text: cap(text.replace(new RegExp(`\\s*(?:,|\\band\\b|\\bfor\\b|\\bby\\b|\\bon\\b|\\bwith\\b|\\bfrom\\b|\\bto\\b|\\bthe\\b)?\\s*(?:the )?${escape(what)}\\b`, "i"), "").trim()), free: true };
    return { error: `The text does not say “${what}”. Tell me the exact words to take out.` };
  }
  if ((m = /^(?:please |can you |could you )*(?:add|mention|include|say|write|state|note)(?: also)?(?: that| a (?:line|sentence|note) (?:about|that|saying(?: that)?))?\s+(.+)$/i.exec(a)) && !/^(?:more )?(?:details?|information|context|words|text)\b/i.test(m[1])) {
    const s = m[1].trim(), full = /\b(?:is|are|was|were|has|have|will|must|should|can|needs?|costs?|starts?|ends?|comes?|arrives?|finish(?:es)?)\b/i.test(s);
    if (field === "title") return { text: `${text.replace(/[.]$/, "")}${/^(?:by|before|on|for|with|in|at|until|from)\b/i.test(s) ? " " : ", "}${s}` };
    return { text: `${text.replace(/([^.!?])$/, "$1.")} ${full ? sentence(s) : /^(?:by|before|on|until)\b/i.test(s) ? sentence(`it is needed ${s}`) : sentence(`please also note ${/^(?:the|a|an|our|their|this)\b/i.test(s) || /^\p{Lu}/u.test(s) ? "" : "the "}${s}`)}` };
  }
  if (/\b(?:translate|urdu|arabic|french|german|spanish|hindi|chinese|language)\b/.test(low)) return { error: "In the demo I polish English texts. In a real setup the assistant writes in other languages too." };
  if (/\b(?:bullets?|points?|list|numbered)\b/.test(low)) { const parts = sentences(text).flatMap((x) => x.split(/;\s+|\n+/)).map((s) => s.trim()).filter(Boolean); return field === "title" ? { error: "A title is one line. Use the note for a list." } : parts.length < 2 ? { error: "There is only one point here. Write a second sentence, and I make a list of them." } : { text: parts.map((s) => `- ${cap(s.replace(/[.]$/, ""))}`).join("\n") }; }
  if (/\b(?:one|single) sentence\b/.test(low)) { const parts = sentences(text); return parts.length < 2 ? { error: "It is one sentence already." } : { text: parts.map((s, i) => (i ? s[0].toLowerCase() === "i" && s[1] === " " ? s : s[0].toLowerCase() + s.slice(1) : s).replace(/[.]$/, "")).join("; ") + "." }; }
  if (/\b(?:capitals?|title case|upper ?case)\b/.test(low)) return { text: text.replace(/(^|\s)(\p{Ll})(?=\p{L}{3,}|\p{L}*$)/gu, (_, s, c) => s + c.toUpperCase()) };
  const style = /\b(?:short\w*|brief\w*|concise|cut|trim\w*|tight\w*|less words|fewer words|compact)\b/.test(low) ? "shorter" : /\b(?:grammar|spell\w*|typos?|correct|punctuation|mistakes?|errors?|proofread)\b/.test(low) ? "grammar" : /\b(?:friend\w*|warm\w*|casual|simpl\w+|plain\w*|easy|easier|informal|relaxed|kind\w*|nicer?|softer)\b/.test(low) ? "friendly"
    : /\b(?:formal|polite\w*|professional\w*|official|serious|business)\b/.test(low) ? "formal" : /\b(?:longer|more|details?|expand|elaborate|explain|fuller|extend)\b/.test(low) ? "detail" : /\b(?:better|improve|rewrite|rephrase|again|clear\w*|different)\b/.test(low) ? "again" : "";
  return style ? { style } : { error: "I did not get that. In the demo I can make a text shorter, more formal, friendlier or fuller, turn it into points, and add, change or remove what you name." };
}

const SAME = { base: "This already reads well. There is nothing to mend.", shorter: "This is as short as it gets without losing a fact.", formal: "This is formal enough already.", detail: "To say more I would have to invent something. Add a name, a date or a reason, and I work it in.", grammar: "The grammar is right already.", friendly: "This is plain and friendly already." };
const key = (s) => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
/** body as the page sends it: { text, original, field, context, style?, instruction? } → { text } or { error }. */
export function enhance(body, { names = [] } = {}) {
  const field = ["title", "note", "details"].includes(body.field) ? body.field : "note", text = String(body.text || "").trim(), original = String(body.original || text).trim(), opts = { names, context: body.context };
  if (text.replace(/[^\p{L}]/gu, "").length < 3) return { error: "Type a few words first." };
  if (text.length > LIMIT[field]) return { error: "The text is too long to enhance." };
  if ((text.match(/[^\p{Script=Latin}\p{N}\p{P}\p{Z}\p{S}\s]/gu) || []).length > text.length * 0.2) return { error: "In the demo I polish English texts. In a real setup the assistant writes in other languages too." };
  if (!/[aeiouy]/i.test(text) || (!/\s/.test(text) && /[^aeiouy\W\d_]{5,}/i.test(text))) return { error: "I could not read a word in this. Write a few words, and I put them right." };
  const own = names.map(([, n]) => n.toLowerCase()).join(" "), small = (text.match(/\p{L}{2,}/gu) || []).filter((w) => !/^\p{Lu}+$/u.test(w)).map((w) => w.toLowerCase()), odd = small.filter((w) => !VOCABULARY.has(w) && !REAL.has(w) && !SPELLING[w] && !SHORT_FORMS[w] && !own.includes(w) && !VOCABULARY.has(w.replace(/(?:e?s|ed|ing|ly|er)$/, "")) && !VOCABULARY.has(w.replace(/(?:ed|ing|er)$/, "e")) && spell(w) === w);
  if (/\b(?:und|der|die|das|wir|nicht|bitte|les|des|une|est|avec|pour|nous|el|los|las|para|por favor|con|che|hai|karo|karna|ka|ki|ko|kar|mein|nahi)\b/i.test(text) && odd.length >= small.length * 0.34) return { error: "In the demo I polish English texts. In a real setup the assistant writes in other languages too." };
  if (small.length > 1 && odd.length > small.length * 0.7) return { error: "I could not read this. Write a few words, and I put them right." };
  const instruction = String(body.instruction || "").trim();
  let style = body.style || "", out, free = false;
  if (instruction) { const f = follow(text, instruction, field, opts); if (f.error) return { error: f.error }; if (f.text) { out = f.text; free = !!f.free; } else style = f.style; }
  const ready = PREPARED[key(original)] || PREPARED[key(text)];
  if (!out) {
    const clean = base(text, field, { ...opts, plain: style !== "grammar" });
    if (style === "again") { out = clean !== text ? clean : styled(clean, "formal", field, opts); style = "base"; }
    else if (ready?.[style || "base"] && key(ready[style || "base"]) !== key(text)) out = ready[style || "base"];
    else out = !style || style === "grammar" ? clean : styled(clean, style, field, opts);
    if (style === "shorter" && out.length > text.length - 3 && !(clean !== text && out.length <= text.length)) out = text;
  }
  const facts = checkFacts(original, out, instruction);
  if (!facts.ok && !free) { const safe = base(text, field, { ...opts, plain: false }); out = checkFacts(original, safe, instruction).ok ? safe : text; }
  return out.trim() && out.trim() !== text ? { text: out.trim() } : { error: SAME[style || "base"] || SAME.base };
}
