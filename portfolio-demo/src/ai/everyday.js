// The words of everyday: a builder says "jobs", a head of finance "paid out", a hospital director "who is looking after it".
// plainWords() puts them in the portal's words before anything reads the question; standsAlone() says when a question names its own
// subject and starts afresh; everyday() answers what no other subject does: who owns a thing, how late, who has too much, what a word means.
import { STOP_WORDS, QUESTION_WORDS, bullets, clip, countOf, dayText, listOf, lowWords, money, sameWord, sumOf, tableOf, upperFirst, when, wordsOf } from "./say.js";
import { MORE_WORDS, findNames } from "./names.js";
import { attention, behindBy, behindLine, behindTable, chip, holdUp, isSlow, lateDays, nextQuestions, page, percentDone, projectSource } from "./facts.js";
import { findPeriod } from "./period.js";
import { arrives, hitsOf } from "./coming.js";
import { find } from "./find.js";
import { inventory, tasks } from "./books.js";
import { poolOf, teamOf } from "./topics.js";
import { rowsFor } from "./talk.js";

// ── the portal's words for what people say ──
const CARE = "managing|handling|looking after|taking care of|overseeing|supervising|heading(?: up)?|dealing with|minding|steering|driving|coordinating|accountable for|on the hook for|answerable for|in charge of|responsible for|running(?! (?:late|behind|over|out|low|short))|leading";
const CARES = "handles?|looks? after|takes? care of|oversees?|supervises?|heads(?: up)?|deals? with|minds|steers|coordinates?";
const SOME = "anyone|anybody|someone|somebody";
const PLAIN = [
  [/\bbe over(?=\W*$| (?:and|by|before)\b)/gi, "finish"],
  [/\b(?:right now|at the moment|at present|at this (?:moment|point|time)(?: in time)?|as of (?:right )?now|presently|these days|nowadays|for the time being)\b/gi, " "],
  [/\b(?:to date|up to now|until now|thus far)\b/gi, "so far"],
  [/\b(good|great|nice|better|excellent|full[- ]time|part[- ]time) job\b/gi, "$1 j\u0002b"], [/\b(?:job|scheme|undertaking)(s?)\b(?! titles?| descriptions?)/gi, "project$1"],
  [/\b(which|what|how many|all|any|the|our|my|these|those|of|other|late|delayed|open|current|ongoing|live|approved|finished|closed|capital|most|\d+) works\b(?! (?:with|for|on|best|well|like|out|order|done|here|offline|without|better)\b)/gi, "$1 projects"],
  [/\b(project|site|contracts?) (?:leads?|leaders?|coordinators?)\b/gi, (m) => (/s$/i.test(m) ? "project managers" : "project manager")], [/\bsite (managers?)\b/gi, "project $1"],
  // the budget
  [/\b(paid|pay|paying|spent|spend) out\b/gi, "$1"], [/\bpay-?outs?\b/gi, "payments"], [/\bdisburse\b/gi, "release"], [/\bdisbursements?\b/gi, "releases"],
  [/\bhow much (?:(?:money|cash|budget) )?(?:(?:has|have) gone|went|did go|has been going) out(?: (?:of )?the door)?\b/gi, "how much has been paid"],
  [/^\W*(?:what(?:'s| is| was)|how (?:much|large|big|high) is) (?:our|the|my) (?:total )?(?:outlay|spend|expenditure|spending)\b/i, "how much has been spent"],
  [/\bhow much (?:budget |money )?(?:headroom|room|slack|leeway)\b(?: (?:do|have|is|there|we|left|got|in|the|budget))*/i, "how much is left to spend"], [/\bleft in the (?:pot|kitty|bank|tank|budget|coffers)\b/gi, "left to spend"],
  [/\bhow much (?:cash|money|budget|funding) (?:do|will|would) (?:we|i) need\b/i, "how much is planned"],
  [/^\W*(?:have|has|did|do|are) (?:we|any(?: of the| of our)?(?: projects?)?|anyone|anybody) (?:gone |blown |bust(?:ed)? |broken |exceeded |blow |exceed |over ?spent |going )(?:over )?(?:any |the |our |its |their |a )?budgets?\W*$/i, "which projects are over budget"],
  [/\b(?:in the red|(?:running|run|ran|gone|going|went) over(?: (?:the |their |its |our )?(?:budgets?|costs?))?(?! (?:\d|the plan|time|schedule|by \d))|(?:blown|blew|bust|busted|exceeded|exceeding) (?:the |their |its |our )?budgets?)/gi, "over budget"],
  [/\bwhat (?:has |have |money |budget )*(?:gone|went) out\b/gi, "how much has been paid"], [/\b(?:losing|wasting|bleeding|burning) (?:money|cash|budget)\b/gi, "over budget"], [/^\W*where are we over budget\b/i, "which projects are over budget"],
  // time
  [/\b(?:dragging(?: on)?|lagging(?: behind)?|(?:falling|fallen|slipping|lag|way|well|badly) behind|behind (?:programme|time|target)|off (?:programme|target)|not on (?:programme|target)|running over (?:time|schedule))\b(?! (?:schedule|plan))/gi, "behind schedule"],
  [/\b(?:stuck|blocked|frozen|gone quiet)\b/gi, "stalled"], [/\bask(?:s|ed|ing)? for the (most|least|largest|biggest)\b/gi, "requested the $1"], [/\b(?:open |our |total |the )*commitments\b/gi, "total of our orders"],
  [/\bhow many projects are not (?:late|delayed|behind(?: schedule| (?:the|their) plan)?)\b/gi, "how many projects are on schedule"], [new RegExp(`\\bprojects? (?:does|do|is|are) (?:nobody|no one|no-one|not anyone) (?:${CARE}|handle|look after|manage|run|managing)\\b`, "gi"), "projects have no project manager"],
  [/\bwrap(?:s|ped|ping)?[- ]up\b/gi, "finish"], [/\bwhen(?:'s| is| was| will be) (?:the )?(?:hand[- ]?over|completion|opening)(?: date)? (?:of|for)\b/gi, "when is the planned finish of"], [/\bwhen (?:do|does|will|can) (.+?) (?:be )?(?:hand(?:ed)?[- ]?over|open(?: its doors)?|be ready|go live)\W*$/i, "when does $1 finish"],
  // the approval
  [/\b(?:awaiting|waiting (?:for|on)|needs?|needing|pending) (?:a |an |the |their |its )?(?:sign[- ]?offs?|green light|go[- ]?ahead)\b/gi, "waiting for approval"], [/\b(?:signed[- ]off|green[- ]?lit|(?:got|get|given|have|has|had|received) the (?:green light|go[- ]?ahead|nod))\b/gi, (m) => (/ the /i.test(m) ? "are approved" : "approved")],
  [/\bprojects? (?:are |is )?(?:live|on the go|in hand|in full swing|under construction)\b/gi, (m) => (/ (?:are|is) /i.test(m) ? "projects are running" : "running projects")], [/\blive projects\b/gi, "running projects"],
  // the people, and the companies
  [/\b(?:sub-?contractors?|subbies|tradesmen|installers)\b/gi, "suppliers"], [/^\W*(?:which|what|who are our) (suppliers|vendors|contractors|companies|firms) (?:do|are) we (?:use|using|work with|working with|have|deal with)\W*$/i, "which suppliers have the most orders"],
  [new RegExp(`\\b(?:is|are) (?:${SOME})(?: of (?:them|us|the managers))?\\b`, "gi"), "who is"], [new RegExp(`\\b(?:does|do|has|have) (?:${SOME}) (?:have|got|has)\\b`, "gi"), "who has"],
  [new RegExp(`^\\W*(?:has|have|did) (?:${SOME}|everyone|everybody|all managers|the managers) (?:replied|reply|answered|answer|responded|respond)(?: yet)?\\W*$`, "i"), "which update requests are not answered yet"],
  [/\b(?:biggest|worst|main|top) (?:headaches?|pain points?|sore spots?|worries|troubles?)\b/gi, "projects that need attention"],
];
/** The same question in the portal's words. Names stay as they are: a project may well be called "Drainage Works". */
export function plainWords(raw, v) {
  v.wordy ||= [...v.projects, ...v.past].map((p) => String(p.name || "")).filter((n) => /\b(?:jobs?|works|schemes?|open|leads?|site|live|over)\b/i.test(n)).sort((a, b) => b.length - a.length);
  const kept = []; let s = raw;
  for (const n of v.wordy) { const i = s.toLowerCase().indexOf(n.toLowerCase()); if (i >= 0) { s = `${s.slice(0, i)}\u0001${kept.length}\u0001${s.slice(i + n.length)}`; kept.push(n); } }
  for (const [re, to] of PLAIN) { const x = s.replace(re, to); if (/[a-z]{2}/i.test(x) || /\u0001/.test(x)) s = x; }
  // "Who is looking after Hillview?" is about projects; "who looks after the orders?" is not.
  const at = new RegExp(`\\bwho(?:'s| is| was|s)? (?:${CARE}|${CARES})\\b(.*)$`, "i").exec(s);
  if (at && !/\b(?:risks?|tasks?|orders?|purchas\w*|prs?|requests?|items?|documents?|payments?|suppliers?|inventory|portal|demo|assistant|office|pmo|team)\b/i.test(at[1])) { const n = findNames(at[1], v); if (n.sites.length || n.projects.length || n.past.length || /\b(?:projects?|them|those|these|it|this|that|ones?)\b/i.test(at[1])) s = `${s.slice(0, at.index)}who manages${at[1]}`; }
  s = s.replace(new RegExp(`\\bwhat(?:'s| is| are| does| do| else is| else does)? ((?:[A-Z]?[\\w.']+ ){1,4}?)(?:${CARE}|handle|look after|oversee|run|manage|supervise)\\W*$`, "i"), (m, who) => (findNames(who, v).people.length || /^(?:he|she|they) $/i.test(who) ? `which projects does ${who.trim()} manage` : m));
  return s.replace(/\u0002/g, "o").replace(/\u0001(\d+)\u0001/g, (_, i) => kept[i]).replace(/\s+/g, " ").replace(/ ([?.,!])/g, "$1").trim() || raw;
}

// ── a question that names its own subject ──
const LEANS = / (?:these|those|them|they|their|theirs|it|its|he|she|his|her|him|there|same|others?|else|both|(?:this|that) (?:one|project|site|person|manager|supplier|year|month)|(?:for|on|of|about|is|was) (?:that|this)) /, OPENS = /^\W*(?:and|but|or|only|just|also|then|what about|how about|same)\b/i;
export const leans = (text) => LEANS.test(` ${wordsOf(text).join(" ")} `) || OPENS.test(text);
const COMPARES = / (?:compare|compared|comparison|versus|vs|difference between|side by side) /;
const BUYS = / (?:buy|buys|bought|buying|order|orders|ordered|ordering|purchase|purchased|purchases|procure|procured|stock|inventory|warehouse|store) | (?:have|got|own) (?:we |you )?(?:any|enough|some) /;
const NOT_GOODS = new Set(("whom deliver delivery deliveries delivered arrive arrived come came still yet late later open pending outstanding missing waiting received large larger largest small value worth total most least more less than over under above below spend spent thousand million dollar dollars euro euros pound pounds dirham dirhams riyal riyals rupee rupees " +
  "supplier suppliers vendor vendors contractor contractors company companies firm firms line lines item items goods stuff things equipment service services material materials consumable consumables asset assets building works class classes inventory purchase purchases purchased order orders ordered buy bought buying procured stock warehouse store enough some any already recently place placed new number many much price prices unit cost average share need needs sort asked currently latest newest draft write add import export clear issue raise").split(" "));
/** "Laptops", "office chairs": the things a question about orders looks for. */
export function goodsOf(text, v) {
  const s = ` ${wordsOf(text).join(" ")} `; if (!BUYS.test(s) || / (?:how (?:do|can) (?:i|we)|in order|purchase requests?|requisitions?|prs?|po|sap|tasks?|proposals?|payments?|paid|photos?|sort|rank|projects?) /.test(s)) return null;
  const names = findNames(text, v), time = new Set(wordsOf(findPeriod(text)?.words || "")), taken = new Set([...names.sites, ...names.suppliers, ...names.people.map((p) => p.name)].flatMap((n) => wordsOf(n)));
  const words = wordsOf(text).filter((w) => w.length > 2 && !STOP_WORDS.has(w) && !time.has(w) && !taken.has(w) && !NOT_GOODS.has(w) && !/^\d/.test(w) && !(QUESTION_WORDS.has(w) || MORE_WORDS.has(w))), about = names.projects[0] || names.past[0];
  if (!words.length || words.length > 3 || names.pos.length || names.how === "code") return null;
  // "Orders of the skills lab" names a project; "any projectors ordered?" names a thing, though a project carries the word.
  const key = about ? wordsOf(about.name) : [], in_ = (w) => key.some((k) => sameWord(k, w)), aimed = about && new RegExp(` (?:for|of|on|at|in|by) (?:the |our |my )?(?:\\w+ )?(?:${words.filter(in_).join("|") || "~"}) `).test(s);
  if (about && (names.how !== "part" || aimed || !(words.some((w) => !in_(w)) || (words.length === 1 && / (?:any|some|enough|new|how many) /.test(s))))) return null;
  return { words, names };
}
/** true = nothing of the talk before belongs to this question. */
export function standsAlone(text, v) {
  const s = ` ${wordsOf(text).join(" ")} `;
  // "What is due this month?" is a whole question; "which are due this month?" goes on with the list.
  if (/^ (?:so |ok )*what (?:is |s |are )?(?:due|planned|expected|coming(?: up)?|finishing|starting|scheduled)(?: to finish)? (?:today|tomorrow|(?:this|next|in|on|before|until|by) .+) $|^ (?:so |ok )*whats (?:due|planned|expected|coming(?: up)?) (?:this|next|in) \w+ $/.test(s)) return true;
  if (LEANS.test(s) || OPENS.test(text)) return false;
  if (COMPARES.test(s)) { const n = findNames(text, v); return n.sites.length + n.people.length + n.projects.length + n.past.length + n.suppliers.length > 1 || (s.match(/ 20\d\d /g) || []).length > 1; }
  if (WORK.test(s) || MEANS.test(s) || MEETS.test(s) || (OWNS.test(s) && / (?:risks?|tasks?) /.test(s))) return true;
  return !!goodsOf(text, v);
}

// ── who owns it ──
const OWNS = / (?:who|whose|whom) (?:\w+ ){0,3}?(?:owns?|owner|owned|responsible|charge|accountable|answerable|looks? after|looking after|takes? care|taking care|handles?|handling|manages?|managing|deals? with|dealing with|carries|assigned|has|name|belongs?|is on) | (?:owners?|person responsible|responsible person) (?:of|for) | whose (?:\w+ ){0,3}(?:risks?|tasks?) /;
const WORST = / (?:most (?:serious|severe|critical|dangerous|important|urgent)|biggest|worst|top|main|highest|largest|greatest|number one|gravest|major) /;
const OWN_WORDS = /^(?:owns?|owners?|owned|responsible|charge|accountable|answerable|looks?|looking|after|takes?|taking|care|handles?|handling|manages?|managing|deals?|dealing|carries|assigned|belongs?|serious|severe|critical|high|medium|low|dangerous|important|urgent|biggest|worst|top|main|highest|largest|greatest|major|gravest|risks?|tasks?|open|late|overdue|person|register|budget|order|number|items?|delivery)$/;
const RANK = ["critical", "high", "medium", "low"], LV = { low: 1, medium: 2, high: 3, critical: 4 };
function owners(v, q, ctx, ask) {
  // "Who looks after the inventory?": the office does, for all of its own lists.
  const w0 = lowWords(), desk = new RegExp(` who(?: is| was)? (?:${CARE}|${CARES}|manages|runs|does|owns|keeps) (?:the |our |all |all the |this )?(?:\\w+ )?(inventory|orders?|purchasing|procurement|payments?|proposals?|approvals?|risk register|register|reports?|registers|${wordsOf(w0.office).join(" ") || "pmo"}|office) $`).exec(q.full);
  if (desk && !q.any) { const head = desk[1] === "office" || desk[1] === wordsOf(w0.office).join(" ") ? teamOf(v).find((m) => /^head/i.test(m.title)) || teamOf(v)[0] : null; return { answer: head ? `**${head.name}**, ${head.title}. The Team & About page shows the whole team.` : `The ${w0.office} does: it keeps the ${desk[1]}. The Team & About page shows who is who there.`, kind: "team", projects: [], sources: [page("Team & About", "team")], followups: v.isPmo ? ["Who has the most open tasks?"] : ["Who are the project managers?"] }; }
  if (/ risks? (?:\w+ )?(?:have no|has no|without an?|without any|with no) (?:owner|name|person) /.test(q.full) && !v.isManager) { const l = v.capex.flatMap((p) => v.risks(p.id).map((r) => ({ p, r }))), none = l.filter((x) => !x.r.owner); return { answer: none.length ? [`**${countOf(none.length, "open risk")}** ${none.length === 1 ? "has" : "have"} no owner:`, "", tableOf(["Risk", "Project"], none.slice(0, 10).map((x) => [x.r.title, x.p.name]))].join("\n") : `Every one of the ${countOf(l.length, "open risk")} has an owner.`, kind: "risks", projects: [], sources: [page("Risks", "risks")], followups: ["What are the high risks?"] }; }
  if (!OWNS.test(q.full) || / (?:portal|demo|assistant|website|app|software) /.test(q.full)) return null;
  const words = q.content.filter((w) => w.length > 2 && !OWN_WORDS.test(w));
  if (/ risks? /.test(q.full)) {
    // The register is not part of a manager's view: the usual answer says so. "Who owns these risks?" goes on with the list before.
    if (v.isManager || q.on.person || (/ (?:these|those|them) /.test(q.full) || / (?:owns?|for|after|of|with) (?:it|this|that|this risk|that risk) $/.test(q.full)) && !WORST.test(q.full)) return null;
    const p = q.named.project, site = q.named.site, level = RANK.find((l) => new RegExp(` ${l} (?:\\w+ )?risks? `).test(q.full)), pool = (p ? [p] : poolOf(v, site ? { site } : {}).pool), all = pool.flatMap((x) => v.risks(x.id).map((r) => ({ p: x, r }))).sort((a, b) => RANK.indexOf(a.r.severity) - RANK.indexOf(b.r.severity) || LV[b.r.probability] * LV[b.r.impact] - LV[a.r.probability] * LV[a.r.impact]);
    const named = words.length ? all.filter(({ p: p1, r }) => words.every((w) => `${r.title} ${r.description} ${p1.name}`.toLowerCase().includes(w.replace(/(?:es|s)$/, "")))) : all, where = p ? ` on **${p.name}**` : site ? ` at **${site}**` : "", base = { kind: "risks", sources: [page("Risks", "risks")], followups: ["What are the high risks?", "Which projects need attention this week?"] };
    if (words.length && !named.length) return { ...base, answer: `No open risk${where} speaks of “${words.join(" ")}”. ${all.length ? `${countOf(all.length, "risk")} ${all.length === 1 ? "is" : "are"} open${where}; the Risks page shows the owner of each.` : ""}`.trim(), projects: [] };
    const one = WORST.test(q.full) && !/ risks /.test(q.full), rows = level ? named.filter((x) => x.r.severity === level) : one || WORST.test(q.full) ? named.filter((x) => x.r.severity === named[0].r.severity) : named;
    if (!rows.length) return { ...base, answer: `No ${level ? `${level} ` : ""}risk is open${where}.`, projects: [] };
    const chips = [...new Map(rows.map((x) => [x.p.id, x.p])).values()].slice(0, 5).map(chip), top = rows[0];
    if (rows.length === 1) return { ...base, answer: `${one ? `The most serious open risk${where}` : level ? `The one ${level} risk${where}` : "That risk"} is “${top.r.title}” on **${top.p.name}** (${top.r.severity}). ${top.r.owner ? `**${top.r.owner}** owns it.` : "Nobody is named as its owner yet."}${top.r.mitigation_plan ? `\n\n**What is done about it:** ${clip(top.r.mitigation_plan, 220)}` : ""}`, projects: chips, on: { project: top.p }, followups: [`Tell me about ${top.p.name}`, ...base.followups] };
    return { ...base, answer: [`**${countOf(rows.length, `open${level || WORST.test(q.full) ? ` ${level || rows[0].r.severity}` : ""} risk`)}**${where}${one ? " share the highest level" : ""}, each with its owner:`, "", tableOf(["Risk", "Project", "Level", "Owner"], rows.slice(0, 10).map(({ p: x, r }) => [r.title, x.name, upperFirst(r.severity), r.owner || "Nobody yet"])), ...(rows.length > 10 ? ["", `The 10 most serious of ${rows.length}.`] : [])].join("\n"), projects: chips };
  }
  if (/ tasks? /.test(q.full) && v.isPmo && !/ (?:most|fewest|least|how many) /.test(q.full)) {
    if (/ (?:has|have) (?:late |open |overdue )?tasks? /.test(q.full) && !words.length) return null;
    const hit = words.length ? find(v, words, { types: ["task"], all: true }).map((h) => h.row).filter((t) => !t.done && !t.removed) : [];
    if (words.length && hit.length && hit.length < 6) { const l = hit.map((t) => { const r = tasks.owner(v, t); return `**${t.title}:** ${r}${t.due_date ? `, due ${when(t.due_date)}` : ""}`; }); return { answer: hit.length === 1 ? `**${tasks.owner(v, hit[0])}** has the task “${hit[0].title}”${hit[0].due_date ? `, due ${when(hit[0].due_date)}` : ""}.` : [`${countOf(hit.length, "open task")} match:`, "", bullets(l)].join("\n"), kind: "tasks", projects: [], sources: [page("PMO Workspace", "goals")], followups: ["Which tasks are late?", "Who has the most open tasks?"] }; }
    if (!words.length || words.every((w) => /^(?:priority|due|week|today)$/.test(w))) return tasks.tell(v, { ...q, who: false, on: {} });
    return null;
  }
  const p = q.named.project || q.named.past;
  if (p && / (?:budget|money|spending|cost) /.test(q.full)) return ask(`Who manages ${p.name}?`);
  // "Who is responsible for the desks?": the project they belong to has a manager.
  if (!q.any && words.length && words.length < 4 && !q.back && !/ projects? /.test(q.full)) {
    const hit = hitsOf(v, words), ps = [...new Set(hit.map((d) => v.project(d.project_id)))].filter(Boolean), w = lowWords(), task = !hit.length && words.length > 1 && v.isPmo && find(v, words, { types: ["task"], all: true }).map((h) => h.row).find((t) => !t.done && !t.removed);
    if (task) return { answer: `**${tasks.owner(v, task)}** has the task “${task.title}”${task.due_date ? `, due ${when(task.due_date)}` : ""}.`, kind: "tasks", projects: [], sources: [page("PMO Workspace", "goals")], followups: ["Which tasks are late?"] };
    if (!hit.length || !ps.length) return null;
    const names = (x) => listOf(v.managers(x.id).map((m) => `**${m}**`)) || `nobody yet, it has no ${w.manager}`, title = (d) => clip(d.revised_title || d.title, 60);
    return { answer: ps.length === 1 ? `${hit.length === 1 ? `“${title(hit[0])}” belongs` : `${upperFirst(countOf(hit.length, "item"))} of that name belong`} to **${ps[0].name}**. Its ${w.manager} is ${names(ps[0])}.` : [`Items of that name belong to ${ps.length} projects:`, "", tableOf(["Item", "Project", upperFirst(w.manager)], hit.slice(0, 8).map((d) => [title(d), v.project(d.project_id).name, listOf(v.managers(d.project_id)) || "nobody yet"]))].join("\n"), kind: "owner", on: ps.length === 1 ? { project: ps[0] } : undefined, projects: ps.slice(0, 5).map(chip), sources: ps.length === 1 ? [projectSource(ps[0])] : [page("Projects", "proj")], followups: ps.length === 1 ? nextQuestions(v, ps[0], ["items"]).slice(0, 3) : ["What is still to arrive?"] };
  }
  return null;
}

// ── how late ──
const LATE = " (?:late|later|delayed|behind|overdue|past|slipping|slipped) ", LATEBY = new RegExp(` how (?:late|delayed|overdue|far behind|badly delayed|much later|long overdue|far (?:past|over|off)) | by how (?:much|many (?:days|weeks|months)|far|long) | how (?:many|much) (?:days|weeks|months|time|points) (?=.*\\b(?:late|later|delayed|behind|overdue|past|slipping|slipped)\\b)| (?:most|longest) (?:late|delayed|overdue|behind) |(?=${LATE})(?: \\w+){1,2} (?:the )?(?:most|longest) `);
const OTHER = / (?:priorit(?:y|ies)|cent(?:re|er)s?|departments?|segments?|categor(?:y|ies)|types?|regions?|groups?|organi[sz]ations?|orders?|proposals?|tasks?|updates?|requests?|prs?|risks?|sap|suppliers?|vendors?|payments?|documents?|reports?|managers?|sites?|campus(?:es)?|stages?|months?|budget|spent|cost|costs|who|why) /;
function howLate(v, q, ctx) {
  const m = LATEBY.exec(q.full); if (!m || OTHER.test(q.full) || q.on.sap || q.on.supplier) return null;
  const bare = / by how /.test(m[0]) && !new RegExp(LATE).test(q.full), leaning = LEANS.test(q.full) || bare || (OPENS.test(q.text) && !q.any);
  if (bare && !/ (?:late|behind|delayed|overdue|slow) /.test(` ${wordsOf(ctx.asked || "").join(" ")} `) && ctx.kind !== "late") return null;
  const past = q.on.past && !q.on.project ? q.on.past : null; if (past) return { answer: `**${past.name}** is a project of an earlier year. The portal keeps no planned finish for those, so it cannot say how late it is; its budget was released ${v.monthsOpen(past) ?? "some"} months ago.`, kind: "past", on: { past }, projects: [], sources: [page("Open Past Projects", "past")], followups: ["Which past projects are still open?"] };
  const one = q.named.project || (leaning && !/ (?:they|them|these|those|their|each) /.test(q.full) ? ctx.on?.project : null);
  if (one) return oneLate(v, one);
  // "How late are the desks?": an item has no planned day of its own.
  const things = q.content.filter((x) => x.length > 2 && !/^(?:late|later|delayed|behind|overdue|past|most|longest|days?|weeks?|months?|slipp\w+|badly|far|long|plan|schedule|finish|deadline)$/.test(x) && !QUESTION_WORDS.has(x));
  if (things.length && !q.any) {
    const hit = hitsOf(v, things); if (!hit.length) return null;
    const known = arrives(v, { ...q, full: ` when do the ${things.join(" ")} arrive `, s: ` when do the ${things.join(" ")} arrive `, text: `when do the ${things.join(" ")} arrive`, content: things, when: true, why: false }, {}), ps = [...new Set(hit.map((d) => v.project(d.project_id)).filter(Boolean))];
    return { ...(known || {}), answer: `The portal keeps no promised day for a single item, so it cannot count how late ${things.length && /s$/.test(things[things.length - 1]) ? "they are" : "it is"}. What it knows:\n\n${known ? known.answer : bullets(hit.slice(0, 6).map((d) => `**${clip(d.revised_title || d.title, 60)}** (${v.project(d.project_id)?.name}): ${v.arrived(d) ? `arrived${d.status_date ? ` ${when(d.status_date)}` : ""}` : "not arrived yet"}`))}${ps.length === 1 && isSlow(v, ps[0]) ? `\n\nThe project itself is ${behindBy(v, ps[0], true)}.` : ""}`, kind: "items", on: ps.length === 1 ? { project: ps[0] } : undefined, projects: ps.slice(0, 5).map(chip), sources: known?.sources || [page("Projects", "proj")], followups: known?.followups || ["What is still to arrive?"] };
  }
  const over = / (?:overdue|past) /.test(q.full), before = leaning && ctx.talk?.conds?.length && !ctx.talk.conds.some((c) => c.id === "past") && !q.any ? rowsFor(v, ctx.talk.conds) : null, { pool, label } = poolOf(v, q.named), list = (before || pool).filter((p) => isSlow(v, p) && (!over || v.late(p)));
  if (!list.length) return { answer: `${before ? "None of these projects" : `No running project${label ? ` ${label}` : v.isManager ? " of yours" : ""}`} is ${over ? "past its planned finish" : "behind its plan"} today.`, kind: "late", projects: [], list: [], sources: [page("Projects", "proj")], followups: ["What is due in the next 30 days?"] };
  if (list.length === 1) return { ...oneLate(v, list[0]), headline: "1 project" };
  const most = / (?:most|longest) /.test(q.full), first = [...list].sort((a, b) => lateDays(v, b) - lateDays(v, a) || v.timeGone(b) - percentDone(b) - (v.timeGone(a) - percentDone(a)))[0];
  return { answer: [most ? `**${first.name}** is the furthest behind: ${behindBy(v, first, true)}.` : `**${countOf(list.length, "project")}**${label ? ` ${label}` : ""} are ${over ? "past the planned finish" : "behind the plan"}.`, "", behindTable(v, list), "", behindLine(v, list)].join("\n"), headline: countOf(list.length, "project"), kind: "late", projects: list.slice(0, 5).map(chip), list: list.map((project) => ({ project })), sources: [v.isManager ? page("Timeline & Schedule", "schedule") : page("Performance", "perf")], followups: [`Why is ${first.name} late?`, "What holds them up?", ...(v.isManager ? [] : ["Which managers have late projects?"])],  ...(before ? { keepTalk: true } : { talkOf: `which projects are ${over ? "past their planned finish" : "late"}${label ? ` ${label}` : ""}?` }) };
}
function oneLate(v, p) {
  const base = { kind: "late", on: { project: p }, projects: [chip(p)], list: [{ project: p }], sources: [projectSource(p)], followups: nextQuestions(v, p).slice(0, 3) };
  if (isSlow(v, p)) return { ...base, answer: `**${p.name}** is **${behindBy(v, p, true)}**. ${v.late(p) ? `The planned finish was ${dayText(p.end_date)} and ${percentDone(p)}% is done.` : `${percentDone(p)}% is done and ${Math.min(100, v.timeGone(p))}% is due by today; the planned finish is ${dayText(p.end_date)}.`}\n\n**What holds it up:** ${holdUp(v, p)}` };
  if (p.workflow_stage === "closed") { const n = p.end_date && p.actual_end_date ? Math.round((Date.parse(p.actual_end_date) - Date.parse(p.end_date)) / 864e5) : null; return { ...base, answer: `**${p.name}** is finished${p.actual_end_date ? `, on ${dayText(p.actual_end_date)}` : ""}${n == null ? "" : n > 0 ? `, ${countOf(n, "day")} after the planned finish` : n < 0 ? `, ${countOf(-n, "day")} before the planned finish` : ", on the planned day"}.` }; }
  if (!v.running(p)) return { ...base, answer: `**${p.name}** is not approved yet, so it is not counted as late.${p.end_date ? ` Its planned finish is ${dayText(p.end_date)}.` : " It has no planned finish yet."}` };
  if (p.pct_complete == null) return { ...base, answer: `**${p.name}** is not past its planned finish${p.end_date ? ` of ${dayText(p.end_date)}` : ": your list gives none"}. Your list does not say how far it is.` };
  return { ...base, answer: `**${p.name}** is not late: ${percentDone(p)}% is done and ${Math.min(100, v.timeGone(p))}% is due by today.${p.end_date ? ` The planned finish is ${dayText(p.end_date)}.` : ""}` };
}

// ── who has too much ──
const WORK = / (?:over ?loaded|over ?worked|over ?stretched|over ?burdened|swamped|snowed under|stretched(?: thin| too thin)?|spread too thin|under water|too (?:much|many|heavy)(?: \w+){0,3} (?:plate|plates|hands|desk|load|projects|work|do)|too much (?:on|to do|work)|(?:too|so|very|most|least|how) busy|(?:the )?busiest(?: (?:project )?(?:managers?|person|people|pm))?|workload (?:of|per|by|for) |(?:spare |free |any )?capacity (?:left|for|to)|(?:could|can|free to|able to) take (?:on |over )?(?:more|another|one more)|has (?:room|time) for) /, WORKS_FOR = / (?:who|whom|whose|managers?|pms?|person|people|staff|he|she|they|team) /;
function workload(v, q) {
  if (!WORK.test(q.full) || !(WORKS_FOR.test(q.full) || q.on.person) || / (?:tasks?|months?|quarters?|weeks?|orders?|suppliers?|vendors?|sites?|campus(?:es)?|year|office|pmo) /.test(q.full)) return null;
  const w = lowWords(), row = (name, ps) => ({ name, ps, late: ps.filter((p) => isSlow(v, p)), released: sumOf(ps, (p) => p.amount_released) }), tail = `The portal counts projects, not hours, so it cannot say who has too much; the judgement stays with you.`;
  const by = new Map(); for (const p of v.capex) for (const m of v.managers(p.id)) by.set(m, [...(by.get(m) || []), p]);
  const rows = [...by].map(([m, ps]) => row(m, ps)).sort((a, b) => b.ps.length - a.ps.length || b.released - a.released), base = { kind: "workload", projects: [], sources: [page("Projects", "proj")] };
  if (v.isManager) { const r = row("", v.capex); return { ...base, answer: `You see your own projects only. You have **${countOf(r.ps.length, "project")}** with ${money(r.released)} released; ${r.late.length ? `${r.late.length} of them ${r.late.length === 1 ? "is" : "are"} late` : "none of them is late"}.`, followups: ["Which of my projects need attention?", "What do I have to do today?"] }; }
  if (!rows.length) return null;
  const one = q.on.person && rows.find((r) => r.name === q.on.person.name);
  if (q.on.person && !one) return null;
  if (one) { const rank = rows.filter((r) => r.ps.length > one.ps.length).length + 1; return { ...base, answer: `**${one.name}** has **${countOf(one.ps.length, "project")}** with ${money(one.released)} released; ${one.late.length ? `${one.late.length} of them ${one.late.length === 1 ? "is" : "are"} late` : "none of them is late"}. ${rank === 1 ? `No ${w.manager} has more.` : `${countOf(rank - 1, w.manager)} ${rank === 2 ? "has" : "have"} more.`} ${tail}`, on: { person: q.on.person }, list: one.ps.map((project) => ({ project })), followups: [`Which projects of ${one.name} are late?`, "Who has the most projects?"] }; }
  const low = / (?:least|capacity|take|room|free|time for) /.test(q.full); if (low) rows.reverse();
  const top = rows.filter((r) => r.ps.length === rows[0].ps.length), late = [...rows].sort((a, b) => b.late.length - a.late.length)[0];
  return { ...base, answer: [`${listOf(top.map((r) => `**${r.name}**`))} ${top.length === 1 ? "has" : "each have"} the ${low ? "fewest" : "most"} projects: ${rows[0].ps.length}.${late.late.length && !low ? ` ${rows.filter((r) => r.late.length === late.late.length).length === 1 ? `Most late projects: **${late.name}**, ${late.late.length}.` : ""}` : ""}`.replace(/ $/, ""), "", tableOf([upperFirst(w.manager), "Projects", "Released", "Late"], rows.map((r) => [r.name, String(r.ps.length), money(r.released), String(r.late.length)])), "", tail].join("\n"), headline: countOf(rows[0].ps.length, "project"), followups: ["Which managers have late projects?", ...(v.isPmo ? ["Who has the most open tasks?"] : []), `Which projects does ${rows[0].name} manage?`] };
}

// ── what a word means, meetings, bills ──
const MEANS = / (?:mean|means|meant|meaning|definition|defined|define|stand for) /;
const TERMS = [
  [/ (?:over ?budget|over the budget|overspent|cost overruns?) /, (v) => ["**Over budget** means that a running project has spent more than the work done so far is worth by its plan, beyond the tolerance set in Settings. It does not mean that the approved budget is used up.", v.capex.filter((p) => v.over(p)), "over budget", "Which projects are over budget?"]],
  [/ (?:overdue|past (?:its |the |their )?(?:planned )?(?:finish|deadline)) /, (v) => ["**Overdue** means that the planned finish has passed and the project is not finished. The portal counts the days since then.", v.capex.filter((p) => v.running(p) && v.late(p)), "overdue", "Which projects are past their planned finish?"]],
  [/ (?:late|delayed|behind(?: (?:the |its |their )?(?:plan|schedule))?|points?(?: behind)?|slow) /, (v) => ["**Late**, or behind the plan, means that the planned finish has passed, or that clearly less work is done than is due by today. Days count from the planned finish; points are the percent due by today less the percent done.", v.capex.filter((p) => isSlow(v, p)), "late", "Which projects are late?"]],
  [/ (?:on (?:schedule|time|track|plan)) /, (v) => ["**On schedule** means that about as much work is done as is due by today, and the planned finish has not passed.", v.capex.filter((p) => v.running(p) && !isSlow(v, p) && v.metrics(p.id).schedule_flag === "on_time"), "on schedule", "Which projects are on schedule?"]],
  [/ (?:needs?|needing) attention /, (v) => [`**Needs attention** means that something stands out: a project is late or over budget${v.isManager ? "" : ", has a high or critical risk"}, has not answered an update request, or has a budget released before the approval.`, attention(v, v.capex).map((x) => x.p), "on that list", "Which projects need attention?"]],
];
/** Words of the work itself. The last mark: the page behind it belongs to the office. */
const GLOSSARY = [
  [/ (?:change requests?|pcrs?) /, "A **change request** is the paper in which a running project asks to change what was approved: its scope, its items, its budget or its dates. It shows the budget before, what is added and the new budget, and it counts once it is confirmed.", ["Change requests", "proj", "Which projects have a change request?"]],
  [/ (?:purchase requests?|purchase requisitions?|prs?) /, "A **purchase request** asks purchasing to buy something for a project. It is pending until it is made; the vendor comparison and the release e-mail then go into the project.", ["PMO Workspace", "goals", "Which purchase requests are still pending?"], true],
  [/ (?:boqs?|bills? of quantit(?:y|ies)) /, "A **bill of quantities** lists every work and material of a building job with its quantity and price, so that offers can be compared line by line. It is kept with the documents of a project.", ["Projects", "proj", "Which documents came in lately?"]],
  [/ (?:comparative statements?|vendor comparisons?) /, "A **vendor comparison** puts the offers of the suppliers for one purchase side by side and names the one that was chosen.", ["PMO Workspace", "goals", "Which purchase requests are still pending?"], true],
  [/ cost cent(?:re|er)s? /, "A **cost centre** is the part of the organisation that a project is booked on, with its own number in the accounts.", ["Projects", "proj", "Where do we stand overall?"]],
  [/ milestones? /, "A **milestone** is a step of the work plan that takes no time of its own: a day by which something has to be reached, for example the handover.", ["Timeline & Schedule", "schedule", "What is due in the next 30 days?"]],
  [/ (?:snags?|snag lists?|snag rounds?|punch lists?) /, "A **snag** is a small fault found at the end of a job, for example a loose tile. The snag list holds them all, and the contractor mends them before the handover.", ["Projects", "proj", "Which projects need attention?"]],
  [/ (?:deliverables?) /, "A **deliverable** is an item that a project has to bring: equipment, furniture or a finished work. The managers tick each one when it has arrived.", ["Projects", "proj", "What is still to arrive?"]],
];
const meaning = (v, q) => {
  if (!MEANS.test(q.full) || q.any) return null;
  const t = TERMS.find(([re]) => re.test(q.full)), w = !t && GLOSSARY.find(([re]) => re.test(q.full));
  if (w) return { answer: w[1], kind: "meaning", projects: [], sources: [page(v.isPmo || !w[3] ? w[2][0] : "Projects", v.isPmo || !w[3] ? w[2][1] : "proj")], followups: v.isPmo || !w[3] ? [w[2][2]] : ["Where do we stand overall?"] };
  if (!t) return null;
  const [text, list, word, next] = t[1](v), n = new Set(list.map((p) => p.id)).size;
  return { answer: `${text}\n\nToday ${n ? `**${countOf(n, "project")}**${v.isManager ? " of yours" : ""} ${n === 1 ? "is" : "are"}` : `no project${v.isManager ? " of yours" : ""} is`} ${word}.`, kind: "meaning", projects: [], sources: [page("Projects", "proj")], followups: n ? [next] : ["Where do we stand overall?"] };
};
const MEETS = / (?:when|what (?:day|date|time)|next|which day)(?: \w+){0,6} (?:meets?|meetings?|committees?|sits|convenes?) /;
function meetings(v, q) {
  if (!MEETS.test(q.full) || / (?:draft|write|prepare|minutes|targets?|goals?|deadlines?|plan|budget|needs?) /.test(q.full)) return null;
  const p = q.named.project, body = / committees? /.test(q.full) ? "committee" : "meeting", hits = find(v, [body], { all: true }).filter((h) => !p || h.project_id === p.id).slice(0, 3);
  return { answer: [`The portal keeps no calendar of meetings, so it cannot say when ${body === "committee" ? "a committee meets" : "the next one is"}.${hits.length ? ` The word “${body}” stands here:` : p ? ` On **${p.name}** no record speaks of one.` : ` No record speaks of a ${body}.`}`, ...(hits.length ? ["", bullets(hits.map((h) => `**${upperFirst(h.title)}:** ${clip(h.text, 150)}`))] : []), ...(p?.end_date ? ["", `The planned finish of **${p.name}** is ${dayText(p.end_date)}.`] : [])].join("\n"), kind: "meetings", on: p ? { project: p } : undefined, projects: p ? [chip(p)] : [], sources: p ? [projectSource(p)] : [], followups: p ? nextQuestions(v, p).slice(0, 3) : ["What is due in the next 30 days?"] };
}
function bills(v, q, ctx, ask) {
  if (!/ (?:owe|owed|owing|invoiced|billed|unpaid|creditors?|payables?) /.test(q.full) || q.on.sap || / (?:projects?|orders?|purchase|answers?|reply|replies|updates?|explanation) /.test(q.full)) return null;
  const at = q.named.project ? ` on ${q.named.project.name}` : q.named.site ? ` at ${q.named.site}` : "", r = q.named.supplier || q.named.person ? null : ask(`How much is released and not yet paid${at}?`);
  return { ...(r || {}), answer: `The portal keeps the payments that were made, not the bills that are still open.${r ? ` The nearest figure is the budget that is released and not yet paid:\n\n${r.answer}` : ""}`, kind: "bills", projects: r?.projects || [], sources: r?.sources || [page("Projects", "proj")], followups: ["How much has been paid?", "Which projects have the most to pay?"].slice(0, 1) };
}
/** Orders of a thing, wherever else its name appears. */
function goods(v, q) {
  const g = goodsOf(q.text, v); if (!g || !v.isPmo) return null;
  const stock = / (?:stock|warehouse|store|have|got|own) /.test(q.full) && !/ (?:ordered|order|orders|bought|buy) /.test(q.full), look = (words) => inventory.tell(v, { ...q, on: { site: g.names.sites[0], supplier: g.names.suppliers[0] }, named: {}, names: { ...g.names, how: "" }, content: words, said: words.join(" ") });
  let r = look(g.words); const tail = g.words.slice(-1);
  if (g.words.length > 1 && /^No order/.test(r.answer)) { const wide = look(tail); if (!/^No order/.test(wide.answer)) r = { ...wide, answer: `No order line carries all of “${g.words.join(" ")}”. For “${tail}”:\n\n${wide.answer}` }; }
  return r && { ...r, on: { site: g.names.sites[0], supplier: g.names.suppliers[0] }, answer: stock ? `${r.answer}\n\nThe inventory lists what was ordered and delivered, not a count of what is in store today.` : r.answer, topic: "inventory" };
}
/** "Only the late ones" after the orders: an order line has no promised day. */
function lateOrders(v, q, ctx) {
  const late = / (?:late|overdue|delayed) /.test(q.full); if (!late || q.any || !v.isPmo || ctx.topic !== "inventory" || / (?:projects?|tasks?) /.test(q.full) || !(LEANS.test(q.full) || OPENS.test(q.text) || / ones? /.test(q.full))) return null;
  return { answer: `An order line has no promised day in the portal, so it cannot say which ones are late; it only knows what was delivered.`, kind: "inventory", topic: "inventory", projects: [], sources: [page("Inventory", "inventory")], followups: ["Which orders have not arrived?"] };
}
/** ask(question) = the assistant itself, for one plain question. */
export function everyday(v, q, ctx, ask) { return meaning(v, q) || lateOrders(v, q, ctx) || meetings(v, q) || owners(v, q, ctx, ask) || workload(v, q) || howLate(v, q, ctx) || bills(v, q, ctx, ask) || goods(v, q); }
/** "And projectors?" after a question about orders: the same question for another thing. */
export function otherGoods(text, ctx, v) {
  const m = ctx.topic === "inventory" && /^\W*(?:and|or|what about|how about|also)(?: any| the| some)? ((?:[a-z-]+ ?){1,3})\W*$/i.exec(text), x = m && goodsOf(`any ${m[1]} ordered`, v);
  return x ? `Did we order any ${m[1].trim()}?` : "";
}
