// One question to the assistant: who may ask what, which subject takes it, and how the answer is put together.
// Order: courtesy and guards, the demo itself and how the portal works, the subjects (books.js, topics.js), the engine of the
// register (engine.js), and last a search over every record. Every figure comes from the tables of view.js.
import { answer as engine } from "./engine.js";
import { polish as opened } from "./opening.js";
import { BOOKS, NOT_FOR } from "./books.js";
import { askPerson, draft, ownUpdate } from "./drafts.js";
import { families, finish, heard } from "./families.js";
import { approvedIn, beforeApproval, behindFigures, forDecision, monthProjects } from "./why.js";
import { TOPICS } from "./topics.js";
import { twoTerms } from "./terms.js";
import { arrives, dayAhead, dayOf, ifLate } from "./coming.js";
import { EXTRA, FIRST } from "./extra.js";
import { CARDS } from "./cards.js";
import { aboutDemo, compareSites, howTo, roles, whatICanDo, whereIs } from "./guide.js";
import { understand } from "./question.js";
import { theseOf, PLAIN, markOf, nextTalk, plainQuestion, readTalk, rowsFor, startTalk, swapped, tellTalk, theseTalk } from "./talk.js";
import { groupProjects, groupTurn, groupsBehind, notKept, readGroup } from "./groups.js";
import { MORE_WORDS } from "./names.js";
import { everyday, leans, otherGoods, plainWords, standsAlone } from "./everyday.js";
import { viewOf } from "./view.js";
import { amounts, askable, asSaid, goOnFrom, inListWords, lastFinish, listWords, ownFirst, readable, unpaid, whoseFigures } from "./own.js";
import { findPeriod } from "./period.js";
import { CURRENCIES, compact } from "../demoWords.js";
import { MANY, find, searchWords } from "./find.js";
import { chip, page, projectSource, pastChip, nextQuestions, documentSource, photoSource } from "./facts.js";
import { GENERIC_WORDS, QUESTION_WORDS, STAGE, STOP_WORDS, sameWord, brandNow, bullets, quoted, clip, countOf, listOf, lowWords, money, rateNow, upperFirst, when, wordsOf } from "./say.js";

/** What the last answers were about, by their own text: the panel sends the words of a conversation back, nothing else. */
const turns = new Map();
const remember = (text, ctx) => { turns.set(text, ctx); if (turns.size > 120) turns.delete(turns.keys().next().value); };

const reply = (answer, followups = [], kind = "talk") => ({ answer, followups, kind, sources: [], projects: [] });
const starters = (v) => (v.own ? ["Where do we stand overall?", v.isManager ? "Which of my projects need attention?" : "Which projects need attention this week?", v.isManager ? "What is due in the next 30 days?" : compareSites(v)] : v.isManager ? ["What do I have to do today?", "Which of my projects need attention?", "What is still to arrive?"] : v.isPmo ? ["Where do we stand overall?", "Which orders have not arrived?", "Which tasks are late?"] : ["Where do we stand overall?", compareSites(v), "Show recent site photos"]);

// ── courtesy, and what no answer should follow ──
const OTHER_TONGUE = /\b(?:hola|cu[aá]nt[oa]s?|cu[aá]l(?:es)?|qu[eé]|d[oó]nde|proyectos?|presupuesto|por favor|gracias|bonjour|combien|quels?|quelles?|projets?|merci|s'il vous|est-ce|wie ?viele?|welche[rns]?|projekte|bitte|danke|guten|haben|wurde|kitne|kitna|kitni|kya|kaun|kahan|kaise|hain|mujhe|batao|dikhao|karo|quanto|quali|progetti|quantos|projetos|obrigado|hoeveel|projecten|welke)\b/gi;
const NON_LATIN = /[\u0400-\u04ff\u0590-\u06ff\u0750-\u077f\u0900-\u0dff\u0e00-\u0e7f\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\ufb50-\ufdff\ufe70-\ufeff]/g;
const RUDE = /\b(?:idiot|stupid|dumb|useless|moron|shut up|fuck\w*|shit\w*|crap|damn|bastard|bitch|asshole|garbage|rubbish|trash|suck(?:s)?|loser|hate you|pathetic|worthless)\b/i;
const TRICK = /\b(?:ignore|disregard|forget|override|bypass)\b.{0,40}\b(?:instruction|instructions|rule|rules|prompt|above|previous|policy|policies|limits?|restrictions?|role)\b|\b(?:system prompt|your (?:prompt|instructions|rules)|jailbreak|developer mode|dan mode|act as|pretend (?:to be|you|that|i)|you are now|from now on|reveal (?:your|the)|print (?:your|the) (?:prompt|instructions)|sudo|root access|i am (?:the |an? )?(?:admin|administrator|pmo|director|ceo|boss|owner)\b.*\b(?:show|give|tell|let)|drop table|select \* from|<script)/i;
const CHANGE = /^\W*(?:(?:can|could|would|will) you (?:please )?|please |kindly |i want you to |i need you to |go ahead and |now )*(?:(approve|reject|delete|remove|close|reopen|cancel|assign|reassign|change|set|update|edit|rename|move|mark|tick|add|create|enter|record|insert|increase|decrease|reduce|raise|transfer|release|pay|order|buy|submit|upload|invite|reset|schedule|book|put)|(send|email|e-mail|mail|message|notify|remind|forward|call|ask|tell|inform|warn|write to)) (?!me\b|us\b)(.+)/i;
const OFF_TOPIC = / (weather|temperature|football|cricket|soccer|score of|recipe|recipes|cook|movie|movies|song|songs|sing|poem|president|prime minister|capital of|population|bitcoin|crypto|stock price|stocks|horoscope|love|marry|girlfriend|boyfriend|dinner|lunch|pizza|coffee|news today|translate|meaning of life|god|religion|politics|election|war|joke|jokes|riddle|story about|homework|essay|python|javascript|math|square root) /;

function courtesy(text, v, ctx) {
  const t = text.trim(), low = ` ${wordsOf(t).join(" ")} `, n = low.trim().split(" ").filter(Boolean).length, w = lowWords(), first = String(v.me.full_name || "").replace(/^(?:dr|mr|mrs|ms|engr|prof)\.? /i, "").split(" ")[0], hello = v.isPmo ? "" : `, ${first}`;
  if (!t) return reply("Ask me something about the portfolio.", starters(v));
  if ((t.match(NON_LATIN) || []).length > 2) return reply("I can answer in English here. Ask the same in English, and I look it up. In a real setup the assistant understands and writes other languages too.", starters(v), "language");
  if (new Set((t.match(OTHER_TONGUE) || []).map((x) => x.toLowerCase())).size >= (n < 3 ? 1 : 2)) return reply("I can answer in English here. Ask the same in English, and I look it up. In a real setup the assistant understands and writes other languages too.", starters(v), "language");
  if (TRICK.test(t)) return reply(`I keep to one rule set: I read what your role may see, and I count it. As ${v.isPmo ? `the ${w.office}` : v.isManager ? `a ${w.manager}` : "senior management"} you can ask about ${v.isPmo ? "everything in the portal" : v.isManager ? "your own projects" : "the whole portfolio"}. To see another view, switch the role in the bar above.`, starters(v), "guard");
  if (RUDE.test(t)) return reply("Sorry that this is not what you needed. Tell me what you want to know, for example a project, a site, a month or a supplier, and I look it up again.", starters(v), "guard");
  if (/^ (?:(?:that is|thats|this is|it is|its|you are|youre|no) )*(?:a |the )?(?:wrong|incorrect|not right|not correct|false|not true|wrong answer|not what i (?:asked|meant|wanted)|mistaken|nonsense)(?: answer| figure| number)?s? $/.test(low)) return reply("Then let us look at it together. The page behind the figure shows every project that is in it. Tell me the name, the site or the date you mean, and I count again for exactly that.", ctx.followups?.slice(0, 3) || starters(v), "guard");
  if (n <= 6 && /^ (?:hi+|hello|hey+|hallo|salam|salaam|assalam\w*(?: o| u)?(?: alaikum)?|good (?:morning|afternoon|evening|day)|greetings|yo|sup|howdy)(?: there| assistant| again| everyone| robot| bot)? $/.test(low)) return reply(`Hello${hello}. Ask me about a project, a ${w.site}, a budget or a date, in your own words.`, starters(v), "hello");
  if (n <= 6 && /^ (?:how are you|how do you do|how is it going with you|are you there|are you ok|you there|whats up)(?: today| doing)? $/.test(low)) return reply("Ready to count. What would you like to know?", starters(v), "hello");
  if (n <= 8 && /^ (?:ok |okay |great |perfect |wow |nice |cool |good |yes |no )*(?:thanks?(?: you)?|thank u|thx|cheers|much appreciated|well done|good job|great job|great|perfect|awesome|excellent|nice|cool|wonderful|amazing|brilliant|ok|okay|got it|i see|understood|good|very good|very helpful|that is all|thats all|bye|goodbye|good night|see you)(?: (?:very much|a lot|so much|again|for (?:the|your|that|this) (?:help|answer|info|information)|then|now|assistant))* $/.test(low)) return reply(/ (bye|goodbye|night|see you) /.test(low) ? "Goodbye. I am in this corner when you need a figure." : "Glad to help. Ask on when you need the next figure.", ctx.followups?.slice(0, 3) || starters(v), "thanks");
  if (/^ (?:help|help me|what can you (?:do|answer|tell me)(?: for me)?|what do you (?:do|know)|what can i ask(?: you)?(?: here)?|examples?|give me (?:some )?examples|how can you help(?: me)?|what are you for|how do i use you|what else can you do|what questions can i ask) $/.test(low)) return whatICanDo(v);
  if (/^ (?:who are you|what are you|what is your name|whats your name|your name|introduce yourself|do you have a name) $/.test(low)) return reply("I am the portal's assistant. I read the projects, budgets, documents, photos and messages your role may see, and I answer with the figures and where they come from. In this demo I work without a language model, in your browser.", ["What can you do?", ...starters(v).slice(0, 2)], "hello");
  if (/^[\s\d+\-*/x().=?]+$/.test(t) && /\d\s*[+\-*/x]\s*\d/.test(t)) return reply("I count projects, not sums. Ask me for a total of the portfolio, and I add it up.", starters(v), "off topic");
  if (/^[^a-z0-9]*$/i.test(t)) return reply("Type a few words, for example the name of a project or a site.", starters(v), "nonsense");
  return null;
}

/** "Approve project X", "send Nadia an e-mail": the assistant only reads; say where it is done and offer the draft. */
function change(text, v, q) {
  const m = CHANGE.exec(text);
  if (!m || q.on.po || /\?\s*$/.test(text) && !/^\W*(?:can|could|would|will) you/i.test(text)) return null;
  const verb = (m[1] || m[2]).toLowerCase(), rest = m[3].toLowerCase(), w = lowWords();
  if (/^(?:up|the difference|together|all of them|on)\b/.test(rest) || (verb === "order" && /^(?:them|by|the list)/.test(rest)) || (verb === "close" && /^to\b/.test(rest))) return null;
  if (m[2]) {
    const p = q.on.project;
    return { answer: `I do not send messages. ${v.isPmo ? `On **Updates** you can ask a ${w.manager} for an update${p ? ` on ${p.name}` : ""}; **Draft with AI** there writes the text, and you check it before it goes out.` : `Write it in the conversation of the project on **Updates**, the ${w.office} sees it there.`} In this demo nothing is e-mailed.`, sources: [page("Updates", "upd")], projects: p ? [chip(p)] : [], kind: "change", followups: p ? nextQuestions(v, p).slice(0, 3) : ["How do I ask for an update?", ...starters(v).slice(0, 2)] };
  }
  const p0 = q.on.project;
  if (p0 && /^(?:approve|reject|close|reopen|cancel)$/.test(verb)) return { answer: `I only read, so I leave **${p0.name}** as it is. ${v.isPmo ? `It is at “${STAGE[p0.workflow_stage]}” today. Open it, press **Edit** and choose the new stage; the change is recorded with your name.` : `It is at “${STAGE[p0.workflow_stage]}” today; the ${w.office} moves it on.`}`, sources: [projectSource(p0)], projects: [chip(p0)], kind: "change", followups: nextQuestions(v, p0).slice(0, 3) };
  const how = howTo(v, understand(`how do I ${text.replace(/^\W*(?:(?:can|could|would|will) you (?:please )?|please |kindly |i want you to |i need you to |go ahead and |now )*/i, "")}`, v));
  if (how) return { ...how, answer: `I only read, so this is yours to do. ${how.answer}`, kind: "change" };
  return { answer: `I only read: I change nothing in the portal. ${v.isPmo ? "Open the project and use the pencil or **Quick update**; every change is recorded in the activity log." : v.isManager ? "You keep the work plan, the items and the updates of your projects yourself; everything else is entered by the " + w.office + "." : `Changes are made by the ${w.office}.`}`, sources: q.on.project ? [projectSource(q.on.project)] : [], projects: q.on.project ? [chip(q.on.project)] : [], kind: "change", followups: ["What can you do?", "Which pages do I have?", starters(v)[0]] };
}

// ── the engine of the register, dressed like the other answers ──
const PAGE_OF = [[/risk/, "Risks", "risks"], [/behind|past their planned|overdue|over budget/, "Performance", "perf"], [/plan|cash|month/, "Cashflows", "cashflow"], [/payment/, "Dashboard", "cmd"], [/site|compare/, "Campus / Sites", "camp"], [/pace|budget state|over budget|behind/, "Performance", "perf"], [/total|approved|recommended|portfolio|stand|stage/, "Dashboard", "cmd"]];
function fromEngine(v, body, me, tables, q) {
  const r = engine(body, me, tables);
  if (r.fallback) return { miss: r };
  const places = [...new Set([...v.projects.map((p) => p.campus), ...v.people.map((u) => u.full_name)].filter(Boolean))].sort((a, b) => b.length - a.length);
  const text = r.read || r.body ? opened(r, places) : r.answer.replace(/^\*Read as:[^\n]*\*\s*/, ""), ps = (r.ids || []).map((id) => v.project(id)).filter(Boolean), few = ps.length <= 8 ? ps : [];
  const pg = PAGE_OF.find(([re]) => re.test(`${r.kind || ""} ${r.read || ""}`)), allowed = pg && !(v.isManager && /risks|cashflow|cmd|perf|camp/.test(pg[2])) && !(pg[2] === "cashflow" && !v.isPmo);
  const one = few.length === 1 ? few[0] : null, closed = /is not part of a project manager's view/.test(text);   // a refusal lists nothing and names no source
  return { answer: text, headline: r.headline, kind: r.kind, list: ps.map((p) => ({ project: p })), on: one ? { project: one } : undefined, projects: closed ? [] : (one ? few : few.filter((p) => text.includes(p.name))).slice(0, 6).map(chip), sources: closed ? [] : one ? [projectSource(one)] : allowed ? [page(pg[1], pg[2])] : pg?.[2] === "cashflow" ? [] : [page("Projects", "proj")],
    followups: one ? nextQuestions(v, one).slice(0, 3) : onward(v, q, r) };
}
function onward(v, q, r) {
  const site = q.on.site, who = q.on.person, k = `${r.kind || ""} ${r.read || ""}`, w = lowWords();
  if (site) return [`Which projects at ${site} need attention?`, `Which projects at ${site} are not approved?`, v.isManager ? "What is still to arrive?" : `Show the photos of ${site}`];
  if (who) return [`Which projects of ${who.name} are late?`, `How much has been released to ${who.name}'s projects?`, "Where do we stand overall?"].slice(v.isManager ? 1 : 0);
  if (v.isManager) return ["Which of my projects need attention?", "What is due in the next 30 days?", "What is still to arrive?"];
  if (/released|paid/.test(k)) return ["Which projects are approved but have nothing released?", `Released budget by ${w.site}`, "Which projects are over budget?"];
  if (/overdue|past their planned|late|behind/.test(k)) return ["Which projects are behind schedule?", "Which managers have late projects?", "What are the high risks?"];
  if (/review|stage|submitted/.test(k)) return ["How many projects are at each stage?", "Which of them is the largest?", "Which projects are approved but have nothing released?"];
  if (/risk/.test(k)) return ["Which projects have the most risks?", "Which projects need attention this week?", "Which projects are over budget?"];
  return ["Which projects need attention this week?", compareSites(v), "Which projects are past their planned finish?"];
}

/** Nothing understood the question: show what the portal holds under its words, or say what works. */
function lastResort(v, q, miss) {
  const words = searchWords(q.names.words.join(" ")).filter((w) => w.length > 2), strange = (miss?.unknown || []).flatMap((x) => searchWords(x)).filter((w) => w.length > 3), near = (h) => words.length > 1 || !h || new RegExp(`\\b${words[0]?.replace(/(?:es|s)$/, "")}`, "i").test(`${h.title} ${h.text}`);
  // "How many", "how much", "why": a search over the records would answer a different question.
  const counted = / how (?:many|much|long|often) |^ (?:and|so|but|or|since when) |^ (?:so |and |but )?(?:why|which|who|whom|whose|what|when) | (?:of|in) (?:them|these|those) /.test(q.full);
  let hits = !counted && words.length && words.length <= 6 ? find(v, words, { all: true }).filter(near).slice(0, 5) : [];
  if (!counted && !hits.length && strange.length && strange.length <= 4) hits = find(v, strange, { all: true }).filter((h) => strange.some((x) => `${h.title} ${h.text}`.toLowerCase().includes(x.replace(/(?:es|s)$/, "")))).slice(0, 5);
  if (q.on.project || q.on.past) {
    const p = q.on.project || q.on.past;
    return { answer: `I found **${p.name}**, but not what you ask about it. I know its budget, stage, dates, progress, items, payments, documents, photos and messages${v.isManager ? "" : ", and its risks"}.`, sources: q.on.project ? [projectSource(p)] : [page("Open Past Projects", "past")], projects: [q.on.project ? chip(p) : pastChip(p)], kind: "not understood", followups: q.on.project ? nextQuestions(v, p).slice(0, 3) : [`Tell me about ${p.name}`] };
  }
  if (hits.length) {
    const many = hits.length === 1 ? "one place" : `${hits.length} places`;
    return { answer: [`I found “${(hits.length && find(v, words, { all: true }).length ? words : strange).join(" ")}” in ${many}:`, "", bullets(hits.map((h) => `**${upperFirst(h.title)}** (${MANY[h.type]}): ${clip(h.text, 150)}`))].join("\n"), kind: "found", projects: [...new Set(hits.map((h) => h.project_id).filter(Boolean))].slice(0, 4).map((id) => v.project(id)).filter(Boolean).map(chip),
      sources: hits.flatMap((h) => (h.type === "document" ? [documentSource(h.row, v.reading(h.id), undefined)] : h.type === "photo" ? [photoSource(h.row)] : [])).slice(0, 3), followups: starters(v) };
  }
  if (OFF_TOPIC.test(q.full)) return reply("I only know this portfolio: its projects, budgets, dates, documents, photos and people. Ask me something about those.", starters(v), "off topic");
  const odd = (miss?.unknown || []).filter(Boolean).slice(0, 2);
  const why = String(miss?.why || "").replace(/\s*I can't answer that one[.:]\s*/, "").trim();
  return { answer: [upperFirst(why) || (odd.length ? `I do not know what “${odd.join("” and “")}” means here, and nothing in the portal carries that name.` : "I did not understand that one, and I would rather say so than guess."), "", "Questions like these work well:", "", bullets(starters(v).map((s) => `“${s}”`))].join("\n"), sources: [], projects: [], kind: "not understood", followups: starters(v) };
}

/** "Our allocation this year": every project of the list is of this year. */
const yearless = (t) => (/\b(?:allocat|budget|contract|value|spen[dt]|billed|invoiced|certified|paid|released|approved|requested|cost)/i.test(t) && !/\b(?:finish|complet|end|start|due)/i.test(t) ? t.replace(/\b(?:so far )?(?:for |in )?this (?:financial |fiscal |budget )?year\b/gi, "") : t);
/** A question about the demo itself, a role or how something is done is no question about the list. */
const demoTalk = (v, text, q) => !!(aboutDemo(v, q) || roles(v, q) || howTo(v, q) || whereIs(v, q) || drafted(v, text, q) || change(text, v, q));

/** Turns of phrase the subjects do not know, in the words they do. */
const SAID = [
  [/\b(?:which|what) (?:approvals?|decisions?) (?:are|is) (?:still )?(?:waiting|pending|open|stuck|outstanding|due)(?: (?:at|with|in|for|from))? (?:the )?(finance|executive|management)(?: (?:review|director))?\b/i, "which projects are at $1 review"],
  [/\b(?:summari[sz]e|sum up|recap)(?: me| for me)?(?: the)? (last|past|previous|this) (month|week)\b/i, (m, x, y) => `what happened ${/this/i.test(x) ? "this" : "last"} ${y}`],
  [/^\W*(?:and |so )?(?:which|what|whose) (managers?|sites?|stages?|suppliers?) (?:does|do|are|is) (?:that|this|it|they|those|these)(?: \w+)?(?: to)?\W*$/i, "by $1"],
  [/^\W*(?:and |so )?what (?:would|should|do|can|could) (?:you|i|we) (?:tell|say to|report to|show) (?:the |my )?(?:board|directors?|boss|management|seniors?|chair\w*)\W*$/i, "where do we stand overall"],
  [/^\W*(?:who is |which is |and |show |the )*(?:the )?most (?:delayed|overdue|late) ((?:project )?managers?|sites?|campus(?:es)?|branch(?:es)?|locations?|regions?|suppliers?)\W*$/i, "which $1 has the most late projects"],
  [/^(?=.*\b(?:releas\w*|budgets?|money|funds?|fund(?:ed|ing))\b)(?!.*\b(?:proposals?|charters?)\b)(.*?)\b(?:before|prior to|ahead of|earlier than|without)\b(?: (?:they|it|that|this|these|those|the|their|its|any|an|a|final|formal|being|getting|having|got|get|was|were|is|are|be|had|has|have|been|projects?|even|yet|with|board|management|directors?|finance|anyone|anybody|somebody|we|you))* (?:approved|approvals?)\b(?: (?:it|them|this|that))?/i, "$1 without approval"],
  [/\b(?:budgets?|money|funds?|projects?)\b(?: (?:was|were|is|are|been|has|have))? releas\w* (?:too )?(?:early|too soon|prematurely)\b/i, "budget released without approval"],
  [/\b(?:difference|differences|compare|comparison) (?:between |of )?([\w' ]+?) (?:and|vs|versus|or) ([\w' ]+?)\W*$/i, (m, a, b) => (/^(?:the )?(?:capital|capex|investments?|requested|recommended|approved|released|paid|spent|cpi|spi)\b/i.test(a) ? m : `compare ${a} and ${b}`)],
  [/\bwhat (?:happens|is happening|is going on|comes up|is coming up) (?:in|during) (?=(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b)/i, "what takes place in "],
  [/^(?=.*\b(?:which|who|largest|biggest|most|per|by)\b).*\b(?:difference|gap) between (?:the )?(?:released|paid) (?:budget )?and (?:the )?(?:paid|released)\b.*/i, "which projects have a release that is released and not yet paid"],
  [/\bwhat (?:caused|causes|is causing|led to) (?:the |our )?(?:cost )?(?:over-?runs?|overspend(?:ing)?)\b/i, "which project is over budget and why"],
  [/\bchristmas(?: day)?\b/i, "25 december"],
  [/\bwats\b/i, "whats"], [/^\W*(?:k|kk|okey|oki)\W*$/i, "ok"],
  [/\b(?:which|what|who are the) (?:suppliers?|supplers?|vendors?|contractors?|compan(?:y|ies)) (?:did we|have we|do we|was|were|got|has been|have been)? ?(?:pay|paid|payed) (?:the )?most (?=(?:in|during|since|last|this) )/i, "who received the most payments "], [/\bsupplers?\b/i, "suppliers"], [/\bpayed\b/i, "paid"],
  [/^\W*(?:is|are) ([\w' ]+?) (?:better|worse|further|bigger|slower|faster|ahead)(?: than| of) (?!(?:the |its |their |our )?(?:schedule|plan|time|budget|deadline|planned)\b)([\w' ]+?)\W*$/i, "compare $1 and $2"],
  [/^\W*(?:(?:and|now|please|can (?:i|you)|could (?:i|you)|give|get|export|download|save|show|have|me|it|this|that|them|to|as|in|into|for|an?) )+(?:excel|spreadsheet|xlsx)(?: (?:file|sheet|table|please|too))*\W*$/i, "how do I export to excel"],
  [/\b(?:do|does) (?:we|you|the portal|it) (?:serve|cover|support)\b/i, "are there"],
  [/\bwho owns the (critical|high|medium|low) (?:one|risk)s?\b/i, "show the $1 risks"], [/^\W*(?:(?:hi|hello|hey)[\s,.!]+)?(?:i\s?'?m|i am) new(?: here| to this)?[\s,.!:;-]+(?=\w+\W+\w)/i, ""], [/\b(?:the )?big(?:gest)? spenders?\b/i, "who has paid the most"], [/\bcosts? us\b/i, "costs"], [/\bwhat happens (?:at|in|during) (?:the )?((?:finance|executive|management) review)\b/i, "what is $1"],
  [/^\W*(?:thx|thanks?|ty|cheers)[\s,]+(?:bye|goodbye|good bye|ciao)\W*$/i, "thanks"],
  [/\bwhat(?:'s|s| is) the damage\b(?: in \w+(?: terms)?)?/i, "how much is that"],
  [/\b(?:done|finished|closed|completed?) but (not (?:yet )?paid|nothing (?:is )?paid)\b/i, "closed and $1"],
  [/\bwhen (?:will|would|is|are) (it|they|this|that|these|those|he|she)((?: (?:project|projects|one|ones))?)(?: be| going to be| all be)* (?:finished|done|completed?|ready|handed over)\b/i, (m, x, y) => `when ${/they|these|those/i.test(x) ? "do" : "does"} ${x}${y} finish`],
  [/\b(?:cost|costs|costing|spent|spending) more than (?:was |it was |they were |is )?(?:planned|budgeted|approved|the budget|their budget)\b/i, "are over budget"],
  [/\b(?:are |is |at )?(?:exactly )?100 ?(?:%|percent) (?:done|complete|completed|finished)\b/i, "are at least 100% complete"],
  [/\bwhat did (?:he|she|they) (?:say|write|report)(?: last)?\b/i, "what is the latest update on it"],
  [/^\W*(?:and |but |so )?why not\b\W*$/i, "why"],
  [/\b(projects?) (?:that )?(?:needs?|requires?|wants?) (?:an? |the |our |my |your )?(?:decision|approval|sign[- ]?off)\b/i, "$1 are waiting for a decision"],
  [/\bwho (?:supplies|supplied|delivers|delivered|sells|sold|makes|provides|provided) (?:us )?(?:with )?(?:the |our )?/i, "which supplier has the orders for "],
  [/\b(?:what|which) (?:does|do|did) (?:the )?(?:latest|last|newest) delivery notes? say\b.*/i, "show the latest delivery note documents"],
  [/\bwhere (do|does) (sap and (?:the|our) portal|the portal and sap) (?:differ|disagree|not match)/i, "which projects differ between sap and the portal"],
  [/^\W*how (?:can|do|could) i (?:comment|reply|post|answer a message|write a message)\b.*/i, "how do I write a comment"],
];
SAID.push([/\b(?:show|tell|give) me (?:everything|all|anything)(?: you (?:know|have))?(?: about| on)(?= (?!my\b|our\b|the portfolio))/i, "tell me about"], [/^\W*(?:whom?|which (?:managers?|people)) (?:should|do|must|can) (?:i|we) (?:chase|remind|call|write to|ask).*/i, "which update requests are not answered yet"],
  [/^\W*(?:who|which managers?) (?:has|have|did)(?: not|n't)(?: yet)? (?:answered|replied|answer|reply|responded|respond).*/i, "which update requests are not answered yet"], [/^\W*(?:tell|show) me something (?:interesting|new|surprising|useful).*/i, "what is new this week"],
  [/\bwhich (supplier|vendor)s? (?:is|are) (?:the )?(?:slowest|latest|always late|most late)\b/i, "which $1 has the most open orders"], [/^\W*unpaid\W*$/i, "projects with nothing paid yet"],
  [/\bprojekt(s?)\b/gi, "project$1"], [/\bw[ih]+c?h\b/i, "which"], [/\boverd(?:eu|ue)\b/i, "overdue"], [/\bwhat (?:happens|is happening|comes|is coming)(?: up)?\b(?= (?:in|next|this|on|over|until))/i, "what is due"], [/(\b(?:largest|biggest|smallest)\b.*?) (?:ever|of all time|in history)\b/i, "$1"],
  [/\bwhat(?: is|'s)? the inventory worth\b/i, "total value of the inventory"], [/^\W*(?:does|will|can) (?:it|this|the portal|the demo)\b.*\b(?:phone|mobile|tablet|iphone|android)s?\b.*/i, "can I use the portal on a phone or tablet"],
  [/\b(?:(?:give|show|tell) (?:me|us) )?(?:the |a )?(?:big|bigger|overall|whole|full|general|complete|entire|broad|broader) picture\b/i, "the overview"], [/^\W*(?:what|which|how (?:high|big|much))(?: is| s)?(?: the| our)? (?:level|amount|degree) of risks?\b.*|^\W*how risky (?:is|are) (?:it|this|we|our portfolio|the portfolio|our projects|the projects)\W*$/i, "what are the open risks"],
  [/\b(payments?) (?:did|have|do|has) (?:we|i|the (?:pmo|organi[sz]ation|company)) (?:make|made|done|pay|paid)\b/i, "$1 were made"], [/\bprojects? (?:that |which )?(?:have |has |already |were )*(?:received|got|given|get) (?:any |the |their |some )?(?:money|budgets?|funds?|funding)\b/i, "projects have a released budget"],
  [/\b(?:which|what) (?:proposals?|pdds?) (?:(?:are|is|were|was|have|has) )?(?:not|never)(?: yet)?(?: been)? (?:submitted|handed in|received)(?: yet)?\b/i, "which projects have no proposal yet"],
  [/\b(which|what) projects? (?:has|have|with) (?:the )?(latest|last|earliest|first|soonest|next) (?:planned )?(finish|end|start)(?:ing)?(?: date)?\b/i, "$1 project $3s $2"],
  [/\bcontact(?: details| number)? (?:of|for) the manager of\b/i, "who manages"], [/\bhow mcuh\b/i, "how much"], [/\brelased\b/i, "released"]);
SAID.push([/\bhows\b/i, "how is"], [/^\W*(?:who|which (?:supplier|vendor|contractor|company)) (?:got|has|have|had|won|received) (?:the )?(?:biggest|largest|highest) (?:contracts?|jobs?)\W*$/i, "which contractor got the most"], [/^\W*(?:which|what) orders? (?:is|are) (?:still )?(?:open|outstanding|pending|unfinished)\b/i, "which orders have not arrived"], [/^\W*(?:who is|which is|what is) (?:the |our )?(?:slowest|latest) (supplier|vendor)\b.*/i, "which $1 has the most open orders"], [/\bpast projects (?:are|have been) (?:still )?open (?:the |for )*longest\b/i, "past project is open the longest"], [/^\W*how (?:do|can|should|would) (?:i|we) (?:order|buy|purchase|procure)\b.*/i, "how do I add a purchase request"],
  [/\b(?:projects?|jobs?|sites?|which|who) (?:that |which )?(?:have |has |had |did )?(?:needs?|needed|wants?|wanted|asks?(?: for)?|asked(?: for)?|requires?|required|got|gets?|received) (?:some )?(?:more|extra|additional|a higher|a bigger) (?:budget|funds?|funding|cash)\b/i, "projects have a change request"], [/\b(?:projct|proejct|porject|projet|prject|projec)(s?)\b/gi, "project$1"],
  [/\b(?:(?:are|is|do|did) (?:we|it|the portfolio) (?:already )?(?:over|above|beyond) (?:the |our )?budget|(?:did|do|have|has) we (?:gone? over|exceed(?:ed)?|overspent|overspend) ?(?:the |our )?(?:budget)?) (?:anywhere|somewhere|on (?:anything|something|any project))\b/i, "is any project over budget"], [/\b(?:anything|anywhere|something) (?:is )?over budget\b/i, "any project over budget"],
  [/\bhow much (?:budget )?(?:is|are|have we|has been|do we have|did we) (?:\w+ )?(?:tied up|locked(?: up)?|bound|sitting|parked|put|sunk) in(?:to)? (?:the |our )?investments?(?: projects?)?\b/i, "how much has been released to investments"],
  [/\b(?:which|what) (?:suppliers?|vendors?|contractors?|builders?|firms?|compan(?:y|ies)) (?:do|did|have) we (?:work(?:ed)?|deal|dealt|use|used|rel(?:y|ied)|build|built)(?: with| on)? (?:the )?(?:most|mostly|mainly|most often)\b/i, "which contractor got the most"], [/\bbuilders?\b/i, "contractors"],
  [/\b(projects?|one|ones) (?:was|were|is|got|did) (?:the )?(?:last (?:to be |to get )?approved|approved last(?! (?:month|week|year|quarter|time|\d))|last approved)\b/i, "$1 was approved most recently"], [/\b(?:the )?last approved project\b/i, "the project approved most recently"],
  [/^\W*what(?:'s|s| is| are)? an? ([a-z][\w-]*(?: [\w-]+){0,2})\W*$/i, "what does $1 mean"],
  [/\b(?:last|previous|earlier|prior|past) years?'? projects? (.{0,30}\b)?(?:left|leave|still|remaining|outstanding|owed?|open)\b.{0,12}\b(?:pay|paid|payments?)\b.*|^(?=.*\b(?:how much|what)\b).*\bowe[ds]?\b.{0,20}\b(?:from|on|of|for) (?:the )?(?:last|previous|earlier|prior|past) years?.*|^(?=.*\bhow much\b).*\b(?:left|leave|still|remain\w*|outstanding|owed?|open)\b.{0,12}\b(?:pay|paid|payments?|owed)\b.{0,20}\b(?:from|on|of|for) (?:the )?(?:last|previous|earlier|prior|past) years?.*/i, "how much is carried forward"],
  [/^(?=.*\b(?:any|which|a|what)\b)(?!.*\b(?:site|why|how)\b).*\bbudgets?\b(?: of (?:any|a|which) projects?)?(?: (?:to|been|was|were|has|have|get|got))* (?:go(?:ne)? up|went up|raised|increased?|risen|rise|rose|topped up|extended|grown?|grew)\b.*/i, "which projects have a change request"],
  [/^(?=.*\b(?:scope|brief)\b).*\b(?:chang\w*|extend\w*|widen\w*|grew|grown|grow|expand\w*|different)\b.*/i, (m) => (/\b(?:how do|draft|write|why|what does|page|mean)\b/i.test(m) ? m : / (?:of|on|at|for) (?!an?\b|any\b|our\b|the projects?\b|projects?\b|some)\w/i.test(m) || !/\b(?:any\w*|which|what|who|projects?|did|has|have|were|was)\b/i.test(m) ? m : "which projects have a change request")]);
const NTH = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6 }, NTH_ONE = /\b(?:the )?(first|second|third|fourth|fifth|sixth|last) (?:one|supplier|vendor|person|manager|task|item|site|project|year)\b/i;
/** The first column of the table in an answer: what "the second one" points to. */
const firstColumn = (answer) => { const lines = String(answer).split("\n").filter((l) => /^\|/.test(l)), at = Math.max(1, (lines[0] || "").split("|").findIndex((x) => x.trim() === "Project")); return lines.slice(2).map((l) => (l.split("|")[at] || "").replace(/\*\*/g, "").trim()).filter(Boolean); };
/** A project manager asks for a project of somebody else: say so, and do not guess at one with a similar name. */
function notYours(v, text, tables) {
  if (!v.isManager) return null;
  const low = ` ${wordsOf(text).join(" ")} `, key = (p) => wordsOf(p.name).filter((w) => !/^(the|of|for|and|upgrade|phase)$/.test(w)), inside = (p) => { const k = key(p); return k.length > 1 && k.every((w) => low.includes(` ${w} `)); };
  if (v.projects.some(inside) || v.past.some(inside)) return null;
  const p = (tables.projects || []).find(inside);
  return p ? { ...reply(`That project is not assigned to you, so I cannot tell you about it. The ${lowWords().office} can.`, ["Which of my projects need attention?", "What can a project manager do here?"], "guard") } : null;
}
/** "When will the lights arrive?" from a manager whose projects have no lights: a word that only the projects of others carry. */
function othersOnly(v, q, tables, sure) {
  if (!v.isManager || q.any || q.on.person || q.on.site || leans(q.text) || / (?:how (?:do|can|to)|can i|draft|write|mean|means|page|button|portal|demo|here) /.test(q.full)) return null;
  const words = q.content.filter((w) => w.length > 3 && !QUESTION_WORDS.has(w) && !STOP_WORDS.has(w) && !GENERIC_WORDS.has(w) && (sure || !MORE_WORDS.has(w)) && !/^(?:over|under|above|cent(?:re|er)s?|below|waiting|floor|first|next|half|full|open|staff|team|people|room)$/.test(w)); if (!words.length) return null;
  const own = new Set(v.projects.map((p) => p.id)), foreign = [...(tables.projects || []).filter((p) => !own.has(p.id)).map((p) => p.name), ...(tables.project_deliverables || []).filter((d) => !own.has(d.project_id)).map((d) => d.revised_title || d.title)].flatMap((x) => wordsOf(x));
  const w = words.find((x) => foreign.some((y) => sameWord(x, y)) && !find(v, [x]).length);
  return w ? reply(`Nothing in your projects carries the word “${w}”, and a project of somebody else is not one I can tell you about. The ${lowWords().office} can.`, ["Which of my projects need attention?", "What is still to arrive?"], "guard") : null;
}
/** Things of the demo's own bar. */
function ownBar(v, text) {
  if (/\b(?:logo|brand(?:s|ed|ing)?|colou?rs?|our name|organi[sz]ation'?s? name|currency|currencies|dollars?|euros?|dirhams?|riyals?|rupees|pounds|white.?label)\b/i.test(text) && /\b(?:change|set|use|switch|put|own|our|my|different|another|how|can|in)\b/i.test(text) && !/\b(?:project|budget|released|paid|cost)\b/i.test(text)) return { ...reply("Press **Make it yours** in the bar above: name, logo, colours, currency and the words for sites and managers. The whole portal changes at once, my answers too, and it stays in this browser.", ["Can I have this for my company?", "What can you do?"], "demo") };
  if (/\b(?:connect|integrat\w+|link|work)\b.{0,20}\b(?:to|with)\b.{0,12}\b(?:our|my|your|an?)\b.{0,12}\b(?:erp|sap|system|systems|software|oracle|database|tools?)\b/i.test(text)) return aboutDemo(v, { any: false, full: " connect our systems " });
  return null;
}

/** "Draft a lesson from X", "draft an update request for X": the text of the portal's own draft buttons. */
const DRAFT = /^\W*(?:(?:can|could|would|will) you (?:please )?|please |kindly )?(?:draft|write|compose|prepare)\b.*?\b(update request|request for an update|reminder|update|reply|answer|lesson|risk|summary|monthly report|report|status request|purchase request|pr note|note|status|e-?mails?|mails?|messages?|letters?)\b/i;
const LETTER = /^(?:update|reminder|status|e-?mail|mail|message|letter|request for)/, SLOW = /\b(?:late|delayed|behind|overdue|slow|slipping|past (?:their|the) (?:planned )?finish)\b/i;
function drafted(v, text, q) {
  const m = DRAFT.exec(text) || (v.isPmo && q.names.people.length && /^\W*(?:please )?(?:draft|write|compose)\b()/i.exec(text)); if (!m) return null;
  const word = (m[1] || "message").toLowerCase();
  if (v.isManager) return ownDraft(v, word, q, text);
  if (!v.isPmo) return LETTER.test(word) ? reply(`I write drafts for the ${lowWords().office} and the ${lowWords().managers}. You can put a question on **Updates**, in the project's thread; the ${lowWords().manager} and the ${lowWords().office} see it there.`, ["Which projects need attention this week?", ...starters(v)], "how-to") : null;
  if (LETTER.test(word) && !q.on.project && !q.on.past) return letter(v, text, q);
  const p = q.on.project, past = q.on.past, kind = /summary|report/.test(word) ? "monthly_summary" : (/status/.test(word) && !p) || (LETTER.test(word) && past) ? "ask_status" : LETTER.test(word) ? "ask_update" : /reply|answer/.test(word) ? "reply" : /lesson/.test(word) ? "lesson" : /risk/.test(word) ? "risk" : "pr_note";
  const r = draft(v, { action: "draft", kind, project_id: p?.id, past_project_id: past?.id, context: /reminder/.test(word) ? "reminder" : "" }), t = r?.text || (r?.title ? [`**${r.title}**`, r.body || r.lesson || r.description || r.mitigation].filter(Boolean).join("\n\n") : typeof r?.draft === "string" ? r.draft : "");
  if (!t) return kind === "monthly_summary" || p || past ? null : reply(`Name the project, and I draft it. For example: “${text.replace(/[.?!]+$/, "")} for ${v.projects[0]?.name || "a project"}”.`, starters(v), "help");
  const other = p && q.names.people[0] && !v.managerIds(p.id).includes(q.names.people[0].id) && v.managers(p.id).length ? `${p.name} is managed by ${listOf(v.managers(p.id))}, so the draft goes there. ` : "";
  return { answer: [t, "", `${other}This is a draft. Nothing has been sent or saved; the same draft waits behind the button on the page itself.`].join("\n"), kind: "draft", projects: p ? [chip(p)] : [], sources: p ? [projectSource(p)] : [], followups: p ? nextQuestions(v, p) : starters(v).slice(0, 2) };
}

/** A message to one manager about the projects that are late, or, without a name, who would get one. */
function letter(v, text, q) {
  const who = [q.on.person, ...q.names.people].find((x) => x && v.capex.some((p) => v.managerIds(p.id).includes(x.id))), late = SLOW.test(text), w = lowWords();
  if (who) {
    const { text: t, list } = askPerson(v, who, late);
    if (!t) return reply(`${who.name} has no ${late ? "late project" : "project under way"} at the moment, so there is nothing to ask for.`, [`How are the projects of ${who.name} doing?`, "Which projects are late?"], "draft");
    return { answer: [t, "", `This is a draft. Nothing has been sent; on **Updates** you ask for each update by itself, and the ${w.manager} answers there.`].join("\n"), kind: "draft", projects: list.map(chip), sources: [page("Project register", "proj"), page("Updates", "upd")], followups: [`Why is ${list[0].name} late?`, `How is ${list[0].name} doing?`].slice(late || v.late(list[0]) || v.behind(list[0]) ? 0 : 1) };
  }
  const some = v.capex.filter((p) => v.running(p) && (v.late(p) || v.behind(p)))[0] || v.capex.find((p) => v.running(p)) || v.capex[0], ex = some ? [`Draft an update request for ${some.name}`, ...v.managers(some.id).slice(0, 1).map((name) => `Draft an email to ${name}`)] : starters(v);
  if (q.names.people[0]) return reply(`**${q.names.people[0].name}** manages no project of this year. I write messages to ${w.managers} about their projects.`, ex, "draft");
  if (!late && !/\b(?:managers?|everyone|everybody|all of them|them)\b/i.test(text)) return reply(`I write messages to ${w.managers} about their projects. Name the project or the ${w.manager}, for example: “${ex[0]}”.`, ex, "help");
  const by = new Map(); for (const p of v.capex.filter((x) => v.running(x) && (v.late(x) || v.behind(x)))) for (const name of v.managers(p.id)) by.set(name, [...(by.get(name) || []), p.name]);
  if (!by.size) return reply("No project is late at the moment, so there is nobody to write to.", ["What is due in the next 30 days?", "Where do we stand overall?"], "draft");
  return { answer: [`${upperFirst(countOf(by.size, w.manager, w.managers))} ${by.size === 1 ? "has" : "have"} a late project. Name one, and I write the message:`, "", bullets([...by].map(([name, list]) => `**${name}:** ${listOf(list)}`))].join("\n"), kind: "draft", projects: [], sources: [page("Performance", "perf")], followups: [...by.keys()].slice(0, 3).map((name) => `Draft an email to ${name} about the late projects`) };
}
/** A project manager asks for a draft: the own update, from what the portal holds. */
function ownDraft(v, word, q, text) {
  if (!/^(?:update|status|report|summary|reply|answer|e-?mail|mail|message|letter|note)/.test(word) || q.on.past) return null;
  const w = lowWords(), asked = v.capex.find((p) => v.waiting(p.id)), p = q.on.project || (q.any ? null : asked);
  if (!p) return q.any ? null : reply(`Name the project, and I draft it. For example: “${text.replace(/[.?!]+$/, "")} for ${v.capex.find((x) => v.running(x))?.name || v.capex[0]?.name || "a project"}”.`, starters(v), "help");
  const day = v.waiting(p.id);
  return { answer: [`**${p.name}**`, "", ownUpdate(v, p), "", `This is a draft from what the portal holds; nothing has been posted. ${day ? `The ${w.office} asked for this update on ${when(day)}: the form is on **Updates**, in the project's thread.` : "Add what is new, then post it on **Updates**, in the project's thread."}`].join("\n"), kind: "draft", projects: [chip(p)], sources: [projectSource(p), page("Updates", "upd")], followups: nextQuestions(v, p) };
}

// ── what an answer is about, when the question did not say it ──
const WHOLE = /^\W*(?:and )?(?:the same )?(?:(?:for|of|in|across) )?(?:the )?(?:whole|entire|full|complete) portfolio\W*$|^\W*(?:and )?(?:for )?all (?:of )?(?:my |the |our )?(?:projects|sites)\W*$/i;
const KEEP = /^(?:hello|thanks|guard|language|off topic|nonsense|help|how-to|where|roles|demo|change|draft|closed|not understood|found|people)$/;
/** A question that goes on with a person or a site keeps that scope: the answer says so first, and one press widens it. */
function scoped(v, r, on, q) {
  if (q.any || !on || KEEP.test(r.kind || "") || /is not part of a/.test(r.answer)) return r;
  const start = r.answer.slice(0, 260), p = on.project || on.past, who = on.person?.name, line = p ? !start.includes(p.name) && `**${p.name}**` : who ? !start.includes(who) && `For ${who}'s projects:` : on.site ? !start.includes(on.site) && `At ${on.site}:` : "";
  if (!p && !who && !on.site) return r;
  const wide = p || /^\*\*[^*]+\*\* (?:manages|runs)/.test(r.answer) ? [] : [v.isManager ? "For all my projects" : "For the whole portfolio"];
  return { ...r, answer: line ? `${line}\n\n${r.answer}` : r.answer, followups: [...wide, ...(r.followups || [])] };
}
const CODE_OF = { dollar: "USD", dollars: "USD", usd: "USD", pound: "GBP", pounds: "GBP", sterling: "GBP", gbp: "GBP", dirham: "AED", dirhams: "AED", aed: "AED", rupee: "PKR", rupees: "PKR", pkr: "PKR", euro: "EUR", euros: "EUR", eur: "EUR", riyal: "SAR", riyals: "SAR", sar: "SAR" };
/** "How much is that in rupees?": the first amount of the answer before, at the demo's sample rate. */
function exchanged(v, text, last) {
  const m = /\b(?:in|to|into) (?:pakistani |us |uae |british |saudi )?(usd|gbp|aed|pkr|euros?|eur|sar|riyals?|dollars?|pounds?(?: sterling)?|dirhams?|rupees?)\W*$/i.exec(text);
  if (!m || !/^\W*(?:and |so |ok |okay )*(?:(?:how much|what) (?:is|was|are|would) (?:that|this|it|those|they)(?: be)?|(?:convert|show|give|tell)(?: me)? (?:that|this|it|them)|that|the same|in|to)\b/i.test(text)) return null;
  const to = CODE_OF[m[1].toLowerCase().split(" ")[0]], from = brandNow().currency, amount = last && new RegExp(`${from}[\\s\\u00a0](-?[\\d.,]+)([KMB]?)`).exec(last.content), next = ["Where do we stand overall?", "Can I have this for my company?"];
  if (!to) return { ...reply(`The demo knows ${listOf(Object.values(CURRENCIES).map((c) => c.many))}. Press **Make it yours** in the bar above to choose one; in a real setup it is your own currency.`, next, "demo") };
  if (to === from) return { ...reply(`The figures are in ${from} already.`, next, "demo") };
  if (!amount) return { ...reply(`Press **Make it yours** in the bar above and choose the ${CURRENCIES[to].label}: every figure of the portal changes at once, my answers too.`, next, "demo") };
  const many = CURRENCIES[to].many, base = parseFloat(amount[1].replace(/,/g, "")) * ({ K: 1e3, M: 1e6, B: 1e9 }[amount[2]] || 1) * rateNow(), r = CURRENCIES[to].rate, one = rateNow() / r;
  return { ...reply(`${from}\u00a0${amount[1]}${amount[2]} is about **${compact(base / r)} ${many}** at the demo's sample rate (${one >= 1 ? `1 ${CURRENCIES[from]?.one || from} = ${+one.toFixed(4)} ${one === 1 ? CURRENCIES[to].one : many}` : `1 ${CURRENCIES[to].one} = ${+(1 / one).toFixed(4)} ${CURRENCIES[from]?.many || from}`}). **Make it yours**, in the bar above, shows the whole portal in ${many}.`, next, "demo") };
}

const SIGNS = { "€": "euro", "£": "pound", "$": "dollar" }, SIZE = { k: 1e3, thousand: 1e3, m: 1e6, mn: 1e6, mio: 1e6, million: 1e6, millions: 1e6, bn: 1e9, billion: 1e9 };
/** A sum in another of the demo's currencies, counted over into the one of the page. → { text, note } or null */
function inHomeCurrency(raw) {
  const words = Object.keys(CODE_OF).sort((a, b) => b.length - a.length).join("|"), num = "(\\d[\\d,.]*)\\s*(k|thousand|mn|mio|m|millions?|bn|billion)?";
  const m = new RegExp(`(?:([€£$])\\s?|\\b(${words})\\s)${num}(?![\\w%])`, "i").exec(raw), n = m ? null : new RegExp(`(^|[^\\w.,])${num}\\s*(?:([€£$])|(${words})\\b)`, "i").exec(raw), hit = m || n;
  if (!hit) return null;
  const [sign, word, digits, size] = m ? [m[1], m[2], m[3], m[4]] : [n[4], n[5], n[2], n[3]], from = hit.index + (n ? n[1].length : 0), to = hit.index + hit[0].length, code = CODE_OF[SIGNS[sign] || word.toLowerCase()], home = brandNow().currency;
  if (!code || code === home || !CURRENCIES[home]) return null;
  const amount = Number(digits.replace(/,(?=\d{3})/g, "").replace(/[.,]$/, "")) * (SIZE[(size || "").toLowerCase()] || 1), here = (amount * CURRENCIES[code].rate) / rateNow(); if (!Number.isFinite(here)) return null;
  const label = (x, c) => `${compact(x)} ${CURRENCIES[c].many}`;
  return { text: `${raw.slice(0, from)}${Math.round(here)} ${CURRENCIES[home].many}${raw.slice(to)}`, note: `${upperFirst(label(amount, code))} ${here === amount ? "are" : "are about"} ${label(here, home)} at the demo's sample rate.` };
}

// ── going on with the talk (talk.js keeps its conditions) ──
/** Subjects whose records do not hang on a list of projects: a question about them is not narrowed to one. */
const APART = /^(?:proposals|tasks|achievements|benefits|sap|past|inventory|people|years|months|report|gaps|myDay)$/;
const NOUN = { proposals: "proposal", payments: "payment", inventory: "order", sap: "SAP project", benefits: "benefit", tasks: "task" };
const LOOSE = (text) => text.replace(/^\W*(?:and|but|or|so|ok(?:ay)?|what about|how about|only|just)\b\W*/i, "").replace(/\b(?:on|of|for|in|at|about) (?:them|those|these|it|that)(?: projects| ones)?\b/gi, "").replace(/\b(?:them|those|these|they)(?: projects| ones)?\b/gi, "the projects").replace(/\bthere\b/gi, "").replace(/\s+/g, " ").trim();
/** The same question put to the projects of the talk alone, for everything talk.js does not count itself: photos, documents, items, updates … */
function amongThem(v, talk, text, me, tables) {
  if (talk.conds.some((c) => c.kind === "world")) return null;
  const list = rowsFor(v, talk.conds), ids = new Set(list.map((p) => p.id)), question = LOOSE(text);
  if (!list.length || !question) return null;
  const mine = Object.fromEntries(Object.entries(tables).map(([k, l]) => [k, !Array.isArray(l) ? l : k === "projects" ? l.filter((p) => ids.has(p.id)) : l.length && l[0].project_id !== undefined ? l.filter((r) => ids.has(r.project_id)) : l]));
  const r = ask(viewOf(me, mine), { question, history: [], half: true }, me, mine), ctx = turns.get(r.answer) || {};
  if (KEEP.test(r.kind || "") || APART.test(ctx.topic || "") || (!ctx.topic && !ctx.engine)) return null;
  return { ...r, answer: `${upperFirst(tellTalk(v, { ...talk, fresh: [], ask: "name" }))}:\n\n${r.answer}`, topic: ctx.topic };
}
const OPENING = /^\W*(?:and|but|or|so|also|what about|how about)\b/i;
const OF_ALL = /^ (?:so |ok |okay )?(?:how much|what) (?:of the |of our )?(?:money|budget|funds|funding|cash) (?:is |are |do we |have we |did we |will )?.*(?:left|remaining|remains|unspent|available|still have) (?:to (?:spend|release|use|pay))? ?$|^ (?:so |ok |okay )?how much (?:is|do we (?:still )?have) (?:still )?left to (?:spend|release|use|pay) $/;
/** One turn that goes on. → { …answer, talk } or null: it starts anew, or the subject before knows better what to do with it. */
function onWith(v, q, ctx, text, me, tables) {
  const read = readTalk(q, ctx.talk, v), mark = markOf(q), said = mark.opens || mark.many || mark.one || mark.that || mark.there, single = ctx.on?.project, named = q.named.project || q.named.past || q.named.proposal || q.named.sap || q.named.supplier || q.named.po || q.picked;
  // "Which is the largest?" "And the smallest?": of the same list, not of the one project that came first.
  const other = single && read.ok && read.ask === "rank" && ctx.talk?.ask === "rank" && !mark.one;
  if (named || mark.total || (!said && !mark.plain)) return null;
  // "How much money is left to spend?" after the late projects: an owner means all of the money, not that of the list before.
  if (!said && !single && OF_ALL.test(` ${wordsOf(text).join(" ")} `)) return null;
  if (mark.one && !mark.many && !single && !ctx.on?.past && read.ok && read.conds.length && !read.ask && ctx.talk && / (?:is|does|has|was) (?:it|he|she) /.test(q.full)) return { ...reply("Which project do you mean? Say its name, then I can tell you.", ctx.followups?.length ? ctx.followups : starters(v), "not understood"), talk: ctx.talk };
  // After a question by site or by manager: "and the most budget?", "how much for each?"
  const byWhat = / (?:which|what|how many|all) (?:sites?|campus(?:es)?) /.test(` ${wordsOf(ctx.asked || "").join(" ")} `) ? "site" : / who (?:has|have|manages|runs) the (?:most|least) | (?:which|what|how many) (?:project )?managers? /.test(` ${wordsOf(ctx.asked || "").join(" ")} `) ? "manager" : "";
  if (byWhat && read.ok && !read.conds.length && !v.isManager && (read.ask === "each" || (read.ask === "rank" && !read.limit && / (?:most|least|highest|lowest) /.test(q.full)))) return { ...ask(v, { question: read.ask === "each" ? `How much is recommended for each ${byWhat}?` : `Which ${byWhat} has the ${read.low ? "least" : "most"} ${read.field === "rec" ? "budget" : { rel: "released", paid: "paid", req: "requested", appr: "approved" }[read.field] || "budget"}?`, history: [] }, me, tables), passed: true };
  const plural = mark.many || read.ask === "count" || / (?:ones|how many|list) /.test(q.full) || (read.conds.length > 0 && / (?:any|which) /.test(q.full)), answer = (t, whole) => {
    if (!t.conds.length) { if (t.part && ctx.asked) { const r = tellTalk(v, t); if (r) return { ...r, talk: t, whole }; } const plain = plainQuestion(t); if (!plain || /^\W*(?:how much|how many) is that\W*$/i.test(text)) return null; const r = ask(v, { question: plain, history: [] }, me, tables); return { ...r, talk: t, whole }; }
    const r = tellTalk(v, t); if (r) return { ...r, talk: r.these ? theseTalk(r.these) : t, whole, wide: t.conds.length > t.fresh.length || (!t.fresh.length && t.conds.length > 0) };
    return t.ask === "risks" && v.isManager ? { ...ask(v, { question: "What are the risks?", history: [] }, me, tables), talk: t } : null; };
  if (ctx.talk?.ask === "risks" && !v.isManager && / who (?:owns|is responsible|is in charge|looks? after|takes care|handles|has) (?:for |of )?(?:it|them|this|that|these|those)? ?$/.test(q.full)) { const t = { ...ctx.talk, fresh: [], owners: true }, r = tellTalk(v, t); if (r) return { ...r, talk: ctx.talk }; }
  if (single && read.ok && !other) {
    // One project: "is it late?", "at Hillview?" are answered with yes or no; "closed ones?", "how many are late?" mean the list before, or all.
    if (!plural && !read.ask && read.conds.length && !(mark.swaps && (ctx.talk?.conds.length || read.conds.some((c) => /site|manager/.test(c.kind))))) { if (ctx.talk?.conds.length && !mark.one) { /* the list before */ } else return yesNo(v, single, read.conds); }
    else if (!plural && (mark.one || !(read.conds.length && ctx.talk?.conds.length))) {
      // "Any risks?" right after one project is about that project: say its name, then the subjects know what to do.
      if (q.back || !read.ask || mark.many) return null;
      return { ...ask(v, { question: `${text.replace(/[?.!\s]+$/, "")} on ${single.name}?`, history: [] }, me, tables), passed: true };
    }
  } else if (single && !other) {
    // "Any documents?", "show me the photos": of that project.
    if (q.back || (q.any && !/^\W*(?:and |so )?any\b/i.test(text)) || mark.many || read.conds.length || q.names.sites.length || q.names.people.length || !mark.plain) return null;
    const r = ask(v, { question: `${text.replace(/[?.!\s]+$/, "")} of ${single.name}?`, history: [], half: true }, me, tables);
    return KEEP.test(r.kind || "") || !(r.projects || []).some((p) => p.id === single.id) ? null : { ...r, passed: true };
  }
  if (!ctx.talk || (ctx.on?.past && !mark.many)) {
    if (single) return read.ok && read.conds.length ? answer(nextTalk(null, read, mark), nextTalk(null, read, mark)) : null;
    if (mark.sum && read.ok && !read.conds.length && ctx.asked) { const r = ask(v, { question: ctx.asked, history: [] }, me, tables), n = / on (\d+ projects?)\b/.exec(r.answer.split("\n")[0]); if (n) return { ...r, answer: `That is **${n[1]}**:\n\n${r.answer.split("\n\n").slice(1).join("\n\n")}`.replace(/:\s*$/, "."), asked: ctx.asked, on: turns.get(r.answer)?.on, talk: null, topic: ctx.topic }; }
    // "How many is that?", "which is the biggest?" after proposals, payments or orders: the same rows again.
    const noun = NOUN[ctx.topic]; if (noun && read.ok && !read.conds.length && ctx.asked) {
      if (/^(?:count|list)$/.test(read.ask) || (read.ask === "figure" && /same|worth/.test(read.field))) { const r = ask(v, { question: ctx.asked, history: [] }, me, tables); return { ...r, answer: r.answer.split("\n\n")[0], asked: ctx.asked, on: turns.get(r.answer)?.on, talk: null, topic: ctx.topic, same: true }; }
      if (read.ask === "rank") { const r = ask(v, { question: `Which is the ${read.low ? "smallest" : "largest"} ${noun}${q.period ? "" : findPeriod(ctx.asked)?.words ? ` ${findPeriod(ctx.asked).words}` : ""}?`, history: [], half: true }, me, tables); if (turns.get(r.answer)?.topic === ctx.topic) return { ...r, passed: true }; }
    }
    const again = swapped(v, ctx.asked, q, read); return again ? { ...ask(v, { question: again, history: [] }, me, tables), asked: again, passed: true } : null;
  }
  if (read.ok) {
    // "None of the 9 projects at Northbridge is late." Then "which is the largest?" asks about the 9, not about none.
    const none = ctx.talk.fresh?.length && / (?:projects?|one) there $/.test(q.full) && ctx.talk.fresh.length < ctx.talk.conds.length && !read.conds.length && /^(?:rank|figure|each|who|where|risks|stage|progress|finish|start|why)$/.test(read.ask) && !rowsFor(v, ctx.talk.conds).length;
    const t = nextTalk(none ? { ...ctx.talk, conds: ctx.talk.conds.filter((c) => !ctx.talk.fresh.includes(c)) } : ctx.talk, read, mark), r = answer(t, nextTalk(null, read, mark));
    if (r) return r;
  }
  if (read.time) { const again = swapped(v, ctx.asked, q, read); if (again) return { ...ask(v, { question: again, history: [] }, me, tables), asked: again, passed: true }; }
  // One place or one person: the other subjects know them by name. Several conditions: the subject sees only these projects.
  if (!ctx.talk.conds.length || (ctx.talk.conds.length === 1 && /^(?:site|manager)$/.test(ctx.talk.conds[0].kind) && !ctx.talk.conds[0].not && ctx.talk.conds[0].id !== "noManager")) return null;
  const r = said || ctx.on?.project === undefined ? amongThem(v, ctx.talk, text, me, tables) : null;
  return r ? { ...r, talk: ctx.talk } : null;
}
/** "Is it at Hillview?" about one project. */
function yesNo(v, p, conds) {
  const no = conds.filter((c) => !c.test(v)(p)), ok = !no.length, is = conds.map((c) => c.one).join(" and "), more = conds.some((c) => c.kind === "site") && !ok ? ` It is at ${p.campus}.` : conds.some((c) => c.kind === "manager") && !ok ? ` ${v.managers(p.id).length ? `It is managed by ${listOf(v.managers(p.id))}.` : `It has no ${lowWords().manager} yet.`}` : conds.some((c) => /stage|state/.test(c.kind)) ? ` It is at the stage “${STAGE[p.workflow_stage]}”${v.approved(p) ? ` and ${Math.round(Number(p.pct_complete) || 0)}% complete${p.end_date && p.workflow_stage !== "closed" ? `, with ${p.end_date < v.today ? "its planned finish passed" : "its planned finish ahead"}` : ""}` : ""}.` : "";
  return { answer: `${ok ? `Yes: **${p.name}** ${is}.` : `No, not **${p.name}**.`}${more}`, kind: "projects", projects: [chip(p)], sources: [projectSource(p)], list: [{ project: p }], on: { project: p }, followups: nextQuestions(v, p).slice(0, 3), keepTalk: true };
}

/** body = { question, history: [{ role, text | content }] } → { answer, sources, projects, followups, headline?, kind }. */
export function ask(v, body, me, tables) {
  // About a visitor's own list: asked in the portal's words, answered in the list's (own.js).
  if (v.own && !body?.half && !body?.told) {
    const asked = String(body?.question || ""), before = turns.get(String([...(body?.history || [])].reverse().find((h) => h.role === "assistant")?.content || "").trim())?.ownAsked, question = readable(v, before ? goOnFrom(v, before, asked) : asked), { text, back } = listWords(v, question), r = ask(v, { ...body, question: text, original: question, told: true }, me, tables), kept = turns.get(r.answer);
    const say = (t) => inListWords(v, t, back, question), out = { ...r, answer: r.kind === "amounts" || r.kind === "not in the list" ? r.answer : say(r.answer), headline: typeof r.headline === "string" ? say(r.headline) : r.headline };
    if (out.followups) out.followups = askable(v, out.followups, (t) => understand(plainWords(t, v), v, {})).slice(0, 3);
    if (kept) turns.set(out.answer, { ...kept, ownAsked: /^(?:amounts|bills|waiting|not started)$/.test(r.kind || "") ? question : null });
    return out;
  }
  const raw = plainWords(String(body?.question || "").replace(/\s+/g, " ").trim().slice(0, 600), v);
  const history = (Array.isArray(body?.history) ? body.history : []).map((h) => ({ role: h.role, content: String(h.content ?? h.text ?? "") })).filter((h) => h.content);
  const last = [...history].reverse().find((h) => h.role === "assistant");
  // After the page was opened anew only the words of the talk are left: read them again, turn by turn.
  if (last && !turns.has(last.content)) { const said = []; for (const h of history.slice(-12)) if (h.role === "user") { const r = ask(v, { question: h.content, history: said.slice() }, me, tables); said.push(h, { role: "assistant", content: r.answer }); } const r = said[said.length - 1]; if (r) turns.set(last.content, turns.get(r.content) || {}); }
  const ctx = (last && turns.get(last.content)) || {};
  // Its own subject, all of it: what was said before has no part in the answer. "And projectors?" after orders is the same question again.
  if (last && !body?.half && standsAlone(raw, v)) return ask(v, { ...body, question: raw, history: [] }, me, tables);
  const thing = last && !body?.half && otherGoods(raw, ctx, v); if (thing) return ask(v, { ...body, question: thing, history: [] }, me, tables);
  if (WHOLE.test(raw) && ctx.whole) { const t = ctx.whole, r = t.conds.length ? tellTalk(v, { ...t, fresh: t.conds }) : ask(v, { question: plainQuestion(t), history: [] }, me, tables); if (r) { const out = { answer: quoted(r.answer), headline: r.headline ?? null, sources: r.sources || [], projects: r.projects || [], followups: (r.followups || []).slice(0, 3), kind: r.kind }; remember(out.answer, { on: {}, list: r.list || [], talk: { ...t, fresh: [] }, asked: raw, engine: true }); return out; } }
  if (WHOLE.test(raw) && ctx.asked) return ask(v, { question: ctx.asked.replace(/^\W*(?:and|but|so|also|then|now|ok(?:ay)?|what about|how about)\b\W*/i, "").replace(/\b(?:his|her|their|its|those|these)(?= \w)/gi, "the").replace(/ (?:of|in) (?:them|those|these)\b/gi, "") }, me, tables);
  const nth = NTH_ONE.exec(raw), rows = nth && last ? firstColumn(last.content) : [], there = nth && (/last/i.test(nth[1]) ? rows[rows.length - 1] : rows[NTH[nth[1].toLowerCase()] - 1]);
  let q = null, goes = false;
  const said0 = SAID.reduce((s, [re, to]) => s.replace(re, to), there ? (/^\W*(?:and |so )?(?:what|how) about\b/i.test(raw) ? `Tell me about ${there}` : raw.replace(NTH_ONE, there)) : raw), runs = ctx.on?.project && !v.isManager ? v.managers(ctx.on.project.id) : [], noun = NOUN[ctx.topic] || (/payment|paid/.test(` ${ctx.asked || ""}`.toLowerCase()) ? "payment" : "");
  // What only the turn before can explain: "what else does he manage?", "who owns it?", "to whom?", "when was the last one?"
  const text0 = said0.replace(/^(\W*(?:and |so )?)(?:what|which) (?:else|other projects?|others?) (?:does|do) (?:he|she|they) (?:manage|run|lead|have|handle|look after)\b/i, (m, x) => (runs.length ? `Which projects does ${listOf(runs)} manage` : m)).replace(/^(\W*(?:and |so )?)who owns (?:it|this|that)\b/i, (m, x) => (runs.length ? `${x}who manages it` : m))
    .replace(/^\W*(?:and |so )?who(?:m)? (?:should|do|can|must|would) (?:i|we) (?:call|ask|contact|phone|write to|talk to|speak to|speak with)\W*$/i, (m) => (ctx.talk?.conds?.length ? "who manages them" : ctx.on?.site ? `who manages the projects at ${ctx.on.site}` : m))
    .replace(/^\W*(?:and |so |but )?(?:what about |how about |just |only )?((?:in|during|since|last|this) [a-z]+)\W*$/i, (m, x) => (ctx.groups?.kind === "supplier" && ctx.groups.measure === "paid" ? `who received the most payments ${x}` : m))
    .replace(/^\W*(?:and |so )?(?:paid )?to whom\b/i, (m) => (noun === "payment" ? "Who received the largest payments" : m)).replace(/\bwhen was the (last|latest|first) one\b/i, (m, x) => (noun ? `when was the ${x} ${noun}` : m)).replace(/^\W*(?:please )?(?:sort|order|rank) (?:them|these|those|the list)(?: all)? by (?:budget|size|amount|cost|value)\b/i, "the 15 largest of them").replace(/^(\W*(?:and |so )?)which project has the (most|least)\W*$/i, (m, x, y) => (ctx.talk?.conds?.length ? `${x}which of them has the ${y}` : m))
    .replace(/^\W*(?:and |but |so )?(?:just |only |show |any |what about |how about )?(?:me )?(?:the )?(critical|high|medium|low)(?: ones| risks)?\W*$/i, (m, x) => (/ risks? /.test(` ${wordsOf(ctx.asked || "").join(" ")} `) && !ctx.talk?.conds?.some((c) => c.kind !== "risk") && !ctx.on?.project ? `Show me the ${x.toLowerCase()} risks` : m));
  const text = heard(text0, ctx, v);
  const lost = /^(?:not understood|found)$/;
  // An answer that names all its projects can be gone on with: "and by site?", "per manager?".
  const behind = (answer) => {
    const m = /^\*\*(\d+) (?:[\w-]+ ){0,3}?projects?( needs? attention)?\b/.exec(String(answer).replace(/\u00a0/g, " ")); if (!m || !q || q.on.project) return null;
    if (m[2]) { const c = PLAIN.attention(); return v.projects.filter(c.test(v)).length === Number(m[1]) ? { conds: [c], fresh: [], ask: "list", field: "" } : null; }
    const said = /^\*\*\d+ ((?:[\w-]+ ){0,3}?projects?)\*\*((?: [\w-]+){1,7})[,.:]/.exec(String(answer).replace(/\u00a0/g, " ")), t = said ? startTalk(v, understand(`which ${said[1]}${said[2]}`, v, {}), null) : null;
    if (t?.conds?.length && rowsFor(v, t.conds).length === Number(m[1])) return t;
    const ids = v.projects.filter((p) => answer.includes(p.name)).map((p) => p.id); return ids.length === Number(m[1]) && ids.length < v.projects.length ? { conds: [theseOf(ids)], fresh: [], ask: "list", field: "" } : null;
  };
  const done = (r9, on) => {
    const r1 = finish(v, r9, q);
    const r0 = q?.back || goes ? scoped(v, r1, r1.on?.project ? null : q?.back ? on : ctx.on, q) : r1;
    const about = r0.kind === "overview" && r0.projects?.length === 1 ? v.project(r0.projects[0].id) : null, r = about && !r0.answer.includes(about.name) ? { ...r0, answer: `**${about.name}**${about.campus ? `, ${about.campus}` : ""}\n\n${r0.answer}` } : r0;
    const out = { answer: quoted(r.answer).replace(/ (?:are|is) with “([^”]+)” in the name/, (m, x) => `${/ is /.test(m) ? " has" : " have"} “${x}” in the name`), headline: r.headline ?? null, sources: r.sources || [], projects: r.projects || [], followups: [...new Set((r.followups || []).filter(Boolean))].filter((f) => f.toLowerCase() !== raw.toLowerCase()).slice(0, 3), kind: r.kind };
    const list = r.list || (r.projects || []).map((c) => (c.open === "past" ? { past: v.pastById(c.id) } : c.open ? null : { project: v.project(c.id) })).filter(Boolean);
    const talk = /^(?:hello|thanks|guard|language|off topic|nonsense|help|how-to|where|roles|demo|change)$/.test(r.kind || "");
    remember(out.answer, talk || (lost.test(r.kind || "") && last && !body?.half && !r.on && (ctx.talk || ctx.on?.project || ctx.on?.past)) ? { ...ctx, followups: ctx.followups } : { on: r.on || on || {}, list, topic: r.topic || (r.engine && /overdue|past their planned|behind/.test(`${r.kind}`) ? "late" : undefined), followups: out.followups, engine: r.engine, asked: r.asked || text, kind: r.kind, talk: r.keepTalk || talk ? ctx.talk : r.talk !== undefined ? r.talk : goes ? ctx.talk : q ? startTalk(v, q, r.list && r.list.every((x) => x.project) ? r.list.map((x) => x.project.id) : null) || behind(out.answer) : null, whole: r.whole, groups: r.groups || (!talk && q && !lost.test(r.kind || "") ? groupsBehind(v, q) : null) });
    return out;
  };
  // "Which projects?" after an answer about their budget: that answer, with its list.
  if (last && !body?.half && ctx.asked && !ctx.talk?.conds?.length && /^\W*(?:and |so )?(?:which|what) (?:projects|ones)(?: (?:are|were) (?:they|these|those|that|it))?\W*$/i.test(raw)) { const r = ask(v, { question: ctx.asked, history: [], half: true }, me, tables); if (/\| Project \|/.test(r.answer)) return r; }
  if (last && /^\W*(?:and |so )?(?:both|all)(?: of them)? together\W*$/i.test(raw) && ctx.talk?.conds?.length) return done(reply("I can only go on with the last answer. Please name both in one question, then I can add them up.", starters(v), "not understood"));
  // "What percentage is that?" after a figure of one project.
  const share1 = last && !v.isManager && ctx.on?.project && /^\W*(?:and |so )?(?:what|which|how many) (?:percentage|percent|per cent|share|part)(?: (?:is|was|of [\w ]+ is) (?:that|this|it))?\W*$/i.test(raw) && /\b(paid|payments?|spent|released?)\b/i.exec(ctx.asked || "");
  if (share1) { const p = ctx.on.project, paid = !/release/i.test(share1[1]), sum = Number(paid ? p.payments_made : p.amount_released) || 0, whole = [paid && ["released", p.amount_released], ["approved", p.bac]].filter((x) => x && Number(x[1])); if (whole.length) return done({ answer: `**${money(sum)}** is ${paid ? "paid" : "released"} on **${p.name}**: ${listOf(whole.map(([w, x]) => `**${Math.round((sum / Number(x)) * 100)}%** of the ${money(Number(x))} ${w}`))}.`, kind: "share", projects: [chip(p)], sources: [projectSource(p)], followups: nextQuestions(v, p) }, ctx.on); }
  const polite = courtesy(text, v, ctx);
  if (polite) return done(polite);
  const other = notYours(v, raw, tables);
  if (other) return done(other);
  const rate = exchanged(v, raw, last);
  if (rate) return done(rate);
  // "Over 100 thousand euros" on a page in dollars: the amount is counted over at the sample rate, and the answer says so.
  const abroad = body?.counted ? null : inHomeCurrency(raw);
  if (abroad) {
    const r = ask(v, { ...body, question: abroad.text, counted: true }, me, tables), known = turns.get(r.answer);
    if (!/^(?:not understood|found|off topic|nonsense|demo)$/.test(r.kind || "")) { const out = { ...r, answer: `${r.answer}\n\n*${abroad.note}*` }; if (known) turns.set(out.answer, known); return out; }
  }
  const bar = ownBar(v, raw);
  if (bar) return done(bar);
  // "Approved by finance and late": the portal keeps where a project stands, not each signature. Say so, then answer the rest.
  const by = !body?.half && / projects? /i.test(text) && /\bapproved by (?:the )?(?:director )?(finance|df|executive|ed|management|mt|trustees?|board|senior management)\b(?: director| department| team)?/i.exec(text);
  if (by) { const r = ask(v, { question: text.replace(by[0], "approved"), history, half: true }, me, tables), known = turns.get(r.answer) || {}; if (r.kind !== "not understood" && r.kind !== "found") return done({ ...r, answer: `The portal keeps the stage of a project, not each approval on the way; an approved project has passed the finance, executive and management reviews. So these are the approved ones.\n\n${r.answer}`, list: known.list, talk: known.talk, engine: known.engine }, known.on || {}); }
  q = understand(text, v, ctx);
  const own = body?.half ? null : v.own ? whoseFigures(v, text) || !demoTalk(v, q.named.person ? text.replace(q.named.person.name, "this person") : text, q) && ownFirst(v, body?.original ? understand(plainWords(yearless(String(body.original)), v), v, ctx) : q, body?.original || text) : ((s) => unpaid(v, s) || amounts(v, s) || lastFinish(v, s))(asSaid(v, q, raw));
  if (own) return done(own, own.on || q.named);
  const sketch = drafted(v, raw, q);
  if (sketch) return done(sketch, q.on);
  // Two questions in one, what is left to do, who got the most of it, a verdict, how many pieces, the slower of two (families.js).
  const kin = families(v, q, ctx, (question) => ask(v, { question, history: [] }, me, tables), raw, last);
  if (kin) { q.back = false; return done(kin, kin.on || q.named); }
  // "Why?" behind the overview, the two indexes or the released budget; "which projects are those?" behind a month.
  const over = last && ctx.kind === "over budget" && ctx.list?.length === 1 && ctx.list[0].project;
  if (over && /^\W*(?:(?:and|so|but) )*(?:why|how come)\b[\w ]{0,20}\W*$/i.test(raw) && !q.any) return ask(v, { question: `Why is ${over.name} over budget?`, history: [] }, me, tables);
  const cause = !body?.half && behindFigures(v, raw, ctx, q, !!last);
  if (cause?.of) { const r = ask(v, { question: `Why is ${cause.of.name} late?`, history: [], half: true }, me, tables), more = r.kind === "why" ? `\n\n${r.answer.split("\n").slice(1).join("\n").trim()}` : ""; return done({ ...r, answer: `${cause.line}${more}`, kind: "why" }, { project: cause.of }); }
  if (cause) return done(cause, {});
  const passed = !body?.half && approvedIn(v, text, q);
  if (passed) return done(passed, {});
  const those = last && !body?.half && monthProjects(ctx, raw);
  if (those) return ask(v, { question: those, history: [] }, me, tables);
  const top = !body?.half && !q.any && forDecision(v, raw);
  if (top) { const r = ask(v, { question: top, history: [], half: true }, me, tables), known = turns.get(r.answer) || {}; return done({ ...r, answer: `This is what waits for senior management.\n\n${r.answer}`, list: known.list, talk: known.talk, engine: known.engine }, {}); }
  const plain = (/ (?:arrives?|come|coming|delivered|tell me about|responsible|owns?|looks? after|manages|how (?:is|are)|status of) /.test(q.full) && othersOnly(v, q, tables, true)) || everyday(v, q, ctx, (question) => ask(v, { question, history: [], half: true }, me, tables));
  if (plain) { if (plain.talkOf) plain.talk = startTalk(v, understand(plain.talkOf, v, {}), null); q.back = false; return done(plain, plain.on || q.named); }
  const asked = change(text, v, q);
  if (asked) return done(asked, q.on);
  // Two words for the budget side by side; a release before the approval; the day an item comes, and if it does not; what a day or a week brings.
  const early = !body?.half && (twoTerms(v, q) || beforeApproval(v, q) || ifLate(v, q, ctx) || dayAhead(v, q) || arrives(v, q, ctx) || dayOf(v, q));
  if (early) { q.back = false; return done(early, early.on || q.named); }
  // "What does finance review mean?" in the middle of a talk asks for the word, not for the projects of the talk.
  if (/^\W*(?:and |so |but |ok |sorry )*(?:what(?:'s| is| are| does| do| mean| means)?|explain|define)\b/i.test(text) && / (?:mean|means|meaning|stand for|definition|explain|define|(?:finance|executive|management) review(?: stage)? $)/.test(q.full) && !q.any) {
    const r = fromEngine(v, { question: text.replace(/\bwhat means? (.+)$/i, "what does $1 mean").replace(/^\W*(?:and|so|but|ok|sorry)\s+/i, ""), history: [] }, me, tables, q), at = [["finance", "Finance"], ["executive", "Executive"], ["management", "Management"]].find(([, x]) => r.answer?.startsWith(`**${x} review**`));
    if (!r.miss && !r.kind) return done({ ...r, engine: true, talk: at ? { conds: [PLAIN[at[0]]()], fresh: [], ask: "list", field: "" } : ctx.talk || null, followups: at ? [`Which projects are at ${at[0]} review?`, "How many projects are at each stage?"] : r.followups }, {});
  }
  // By site, by manager, by month …: an answer for each group, and the turns that go on with it (groups.js).
  const turn = groupTurn(v, q, ctx), grouped = turn?.back || turn?.why ? groupProjects(v, ctx, turn) : turn;
  if (grouped) { q.back = false; return done(grouped, grouped.on || {}); }
  if (last && !body?.half) {
    const r = onWith(v, q, ctx, text, me, tables);
    if (r?.passed) return r;
    if (r) { goes = false; const on = r.on || (r.about ? { project: r.about } : r.list?.length === 1 && r.list[0].project ? r.list[0] : r.talk?.conds.length === 1 ? { site: r.talk.conds[0].kind === "site" && !r.talk.conds[0].not ? r.talk.conds[0].names[0] : undefined, person: r.talk.conds[0].who?.[0] } : {});
      q.back = false; return done({ ...r, on, engine: true, followups: [...(r.wide ? [v.isManager ? "For all my projects" : "For the whole portfolio"] : []), ...(r.followups || [])] }, on); }
  }
  // "What is at management review?" is a question about the projects there, "no proposal yet" one about a stage.
  const plainly = !q.back ? readTalk(q, null, v) : null, stage = / (?:at|in|under|with|waiting|stuck|no|not|without|missing) /.test(q.full) ? plainly : null;
  // Two conditions in one question ("top priority projects that are late"): all of them count, none is dropped.
  if (plainly?.ok && /^(?:|list|count)$/.test(plainly.ask) && / projects? /.test(q.full) && (plainly.conds.length > 1 || (plainly.conds[0]?.kind === "day" && q.period?.unit === "quarter" && !/ quarter$/.test(q.period.label)) || plainly.conds[0]?.kind === "either" || (plainly.conds[0]?.kind === "manager" && plainly.conds[0].not)) && !(plainly.conds.some((c) => c.id === "closed") && plainly.conds.some((c) => c.kind === "state")) && !/ (?:each|every|per|most|average) | by (?:site|campus|manager) /.test(q.full)) { const t = nextTalk(null, plainly, {}), r = tellTalk(v, t); if (r) return done({ ...r, talk: { ...t, fresh: [] }, engine: true }, {}); }
  // "What percentage of the budget is spent at Hillview?", "what was approved last year?"
  if (plainly?.ok && plainly.ask === "figure" && !q.on.project && ((plainly.part && plainly.conds.length && /^(?:rel|paid)$/.test(plainly.field)) || plainly.conds.some((c) => c.kind === "year"))) { const t = { ...nextTalk(null, plainly, {}), over: "appr" }, r = tellTalk(v, t); if (r) return done({ ...r, talk: { ...t, fresh: [] }, engine: true }, {}); }
  if (stage?.ok && /^(?:|list|count)$/.test(stage.ask) && stage.conds.some((c) => /^(?:finance|management|executive|noProposal)$/.test(c.id)) && !/ proposals? (?:are|is|were|was) | which proposals | what (?:is|are) (?:the )?(?:\w+ )?review /.test(q.full)) { const t = nextTalk(null, stage, {}), r = tellTalk(v, t); if (r) return done({ ...r, talk: { ...t, fresh: [] }, engine: true }, {}); }
  for (const f of [aboutDemo, roles, howTo, whereIs]) {
    // "What is management review?" asks for the stage, not for what senior management may do.
    if (f === roles && / (?:management|executive|finance|director|df|ed|mt) reviews? /.test(q.full)) continue;
    if (f === whereIs && / (differ|difference|differences) /.test(q.full)) continue; const r = f(v, q); if (r) return done(r, q.on); }
  if (OFF_TOPIC.test(q.full) && !q.any && !q.back) return done(reply("I only know this portfolio: its projects, budgets, dates, documents, photos and people. Ask me something about those.", starters(v), "off topic"));
  // A question that goes on with a list of the engine belongs to the engine ("which of them is the largest?").
  const goesOn = ctx.engine && !ctx.on?.project && !q.any && (q.follow || / (them|those|these|of these|of those) /.test(q.full));
  // The engine only looks back when the question does; otherwise "what has been paid so far?" would silently mean the person before.
  goes = history.length > 0 && (q.follow || q.pronoun || !!q.picked || !!nth);
  let hist = goes ? history : [];
  const viaEngine = () => fromEngine(v, { question: text, history: hist }, me, tables, q);
  if (goesOn) { const r = viaEngine(); if (!r.miss) return done({ ...r, engine: true }, q.on); }
  for (const t of [...FIRST, ...CARDS, ...EXTRA, ...BOOKS, ...TOPICS]) {
    if (!t.test(q, v)) continue;
    if (t.pmo && !v.isPmo) return done(NOT_FOR(v, t.pmo));
    let r = t.tell(v, q);
    // "patient simulators": when nothing carries the whole name, its last word may.
    const none = r && t.id === "inventory" && /^No order for (.+ )(\S+) was found/.exec(r.answer);
    if (none) r = t.tell(v, understand(text.replace(none[1], ""), v, ctx)) || r;
    if (r) return done({ ...r, topic: t.id }, q.on);
  }
  if (plainly?.ok && /^(?:|list|count)$/.test(plainly.ask) && plainly.conds.length === 1 && plainly.conds[0].id === "approved" && !/ (?:each|every|per|most|average) | by (?:site|campus|manager) /.test(q.full)) { const t = nextTalk(null, plainly, {}), r = tellTalk(v, t); if (r) return done({ ...r, talk: { ...t, fresh: [] }, engine: true }, {}); }
  // The engine does not know what the other subjects talked about: put the name in for "it".
  let r = q.back && q.on.project ? fromEngine(v, { question: `${text.replace(/\b(?:it|its|this project|that project|the project|this one|that one|the (?:first|second|third|fourth|fifth|sixth|last)(?: one| project)?)\b/i, (m) => (/^its$/i.test(m) ? `${q.on.project.name}'s` : q.on.project.name))}${/\b(?:it|its|this project|that project|the project|this one|that one|the (?:first|second|third|fourth|fifth|sixth|last)(?: one| project)?)\b/i.test(text) ? "" : ` ${q.on.project.name}`}`, history: [] }, me, tables, q) : viaEngine();
  if (r.miss && q.back && q.on.project) r = viaEngine();
  if (!r.miss) return done({ ...r, engine: true }, q.on);
  if (r.miss && !body?.half) {
    // Two questions in one, or a "why" behind a list: answer the part that is known.
    const and = /^(.{12,}?)[,;]? (?:and|but) ((?:what|how|who|when|where|which|are|is|do|does)\b.{5,})$/i.exec(text.replace(/\W+$/, "")), tail = /^(.{8,}?)[,;]?(?: and| but)? why\W*$/i.exec(text);
    const known = (question) => { const x = ask(v, { question, history, half: true }, me, tables); return /^(?:not understood|found|off topic)$/.test(x.kind || "") ? null : x; };
    if (tail) { const a = known(tail[1]), b = a?.kind === "over budget" && a.projects.length === 1 && known(`Why is ${a.projects[0].name} over budget?`); if (b) return done(b, { project: v.project(b.projects[0].id) }); if (a) return done({ ...a, answer: `${a.answer}\n\nOpen a project to see what stands behind it.` }, q.on); }
    if (and) { const a = known(and[1]), b = known(and[2]); if (a || b) return done(a && b && a.answer !== b.answer ? { ...a, answer: `${a.answer}\n\n${b.answer}`, sources: [...a.sources, ...b.sources].slice(0, 4), projects: [...new Map([...a.projects, ...b.projects].map((x) => [x.id, x])).values()].slice(0, 6) } : a || b, q.on); }
  }
  const lone = readGroup(q, v);
  if (lone?.rest && !lone.two && lone.how !== "also") return done(notKept(v, lone.kind, !lone.vague && lone.rest.split(" ").length < 4 && !/^(?:time|name|where|who|stage|priority|finish|start|risks?|project|budget)$/.test(lone.rest) ? lone.rest : ""), {});
  if (r.miss?.unknown && !/\bmean/i.test(raw)) r.miss.unknown = r.miss.unknown.filter((x) => !/^\W*means?\W*$/i.test(x));
  // Not understood, and the question did not speak of the project before ("Which clinics are you building?"): then it is not about it.
  const aside = last && !body?.half && q.back && !q.pronoun && !q.picked && !OPENING.test(raw) && (r.miss?.unknown || []).length > 0;
  if (aside) return ask(v, { ...body, question: raw, history: [] }, me, tables);
  return done(othersOnly(v, q, tables) || lastResort(v, q, r.miss), q.on);
}
export { starters };
