// One question, read: which words are left once the names and the time are taken out, what it points back to, how many it wants.
import { NUMBERS, QUESTION_WORDS, STOP_WORDS, corrected, wordsOf } from "./say.js";
import { MORE_WORDS, findNames } from "./names.js";
import { findPeriod } from "./period.js";

const VOCABULARY = new Set([...QUESTION_WORDS, ...MORE_WORDS]);
/** Words that only dress a question up. */
const DRESSING = new Set(("status progress story situation going doing brief briefly explain background look full picture state stand stands position happening track well report update updates short quick more bit little " +
  "deep further whole back together latest running run currently project projects one ones please everything anything else kind sort words word sentence sentences line lines minute minutes me us i you").split(" "));
const ORDER = { first: 0, second: 1, third: 2, fourth: 3, fifth: 4, sixth: 5, "1st": 0, "2nd": 1, "3rd": 2, "4th": 3, "5th": 4 };

/** Years of SAP or of the past, and anything else that lies outside this year's projects. */
export const looksWide = (text) => /\bsap\b|\ball (?:the )?(?:years|projects ever)\b|\bever\b|\b(?:ten|10) years\b|\bfy ?(?:20)?(?:1\d|2[0-5])\b|\b20(?:1\d|2[0-5])\b|\bsince (?:the )?beginning\b|\bhistor/i.test(text);

/**
 * ctx = what the turn before was about: { on, topic, list, period }.
 * q.s = the question without names, put right, with a space at both ends, ready for / word /.test().
 */
export function understand(text, v, ctx = {}) {
  const names = findNames(text, v, { wide: looksWide(text) }), fix = (w) => (w.length < 5 || STOP_WORDS.has(w) || VOCABULARY.has(w) || v.names.all.has(w) ? w : corrected(w, VOCABULARY, 5) || w);
  const s = ` ${names.words.map(fix).join(" ")} `, full = ` ${wordsOf(text).map(fix).join(" ")} `, period = findPeriod(text), raw = String(text || "").trim();
  const has = (re) => re.test(s), hasAny = (re) => re.test(full);
  const timeWords = new Set(period ? wordsOf(period.words) : []);
  const content = s.trim().split(" ").filter((w) => w && !STOP_WORDS.has(w) && !DRESSING.has(w) && !timeWords.has(w) && !/^\d+$/.test(w));
  const named = { project: names.projects[0], past: names.past[0], proposal: names.proposals[0], person: names.people[0], site: names.sites[0], supplier: names.suppliers[0], sap: names.sap.length === 1 ? names.sap[0] : undefined, sapList: names.sap.length > 1 ? names.sap : undefined, po: names.pos[0] };
  const any = Object.values(named).some(Boolean);
  // "The second one" of the list in the answer before.
  let picked = null;
  const nth = / (?:the |number |no )?(first|second|third|fourth|fifth|sixth|1st|2nd|3rd|4th|5th|last)(?: one| project| of them)? /.exec(s) || / (?:number|no|nr) (\d) /.exec(s);
  if (!any && nth && ctx.list?.length && !/ (first|last) (of|day|week|month|\d)/.test(s) && s.trim().split(" ").length <= 9) picked = ctx.list[nth[1] === "last" ? ctx.list.length - 1 : /^\d$/.test(nth[1]) ? nth[1] - 1 : ORDER[nth[1]]] || null;
  const pronoun = / (it|its|itself|he|she|his|her|him|they|their|them|theirs) /.test(s) || / (this|that|the same) (project|one|site|person|manager|supplier|proposal) /.test(s) || (/ there /.test(s) && !/ (is|are|was|were|be) there | there (is|are|was|were) /.test(s)) || / (why|how come|the reasons?|the causes?) $/.test(s) || /^ (why|how come|since when|until when|by when|when|who|where|how much) $/.test(s);
  const starts = /^\W*(?:and|but|so|also|then|ok(?:ay)?|what about|how about|and what about|what else|same for|now)\b/i.test(raw) || (any && !content.length && s.trim().split(" ").length <= 5) || / (?:of|in) (?:them|those|these) | (?:those|these)(?: (?:projects|ones))? /.test(full);
  // Without such a word a question stands on its own, whatever was talked about before. Two exceptions: a short question right after an
  // answer about one project ("what are the risks?"), and a word or two that are no question at all ("the largest?").
  const all = full.trim().split(" ").length, wide = / (projects?|portfolio|total|totals|overall|altogether|combined|sites?|campus|campuses|managers|all|every|each|any|everything|programme|capex|orders|tasks|suppliers?) /.test(full);
  const follow = starts || (!any && !wide && !(period && content.length) && (ctx.on?.project || ctx.on?.past ? content.length <= 2 && all <= 7 : content.length <= 2 && all <= (ctx.list?.length || ctx.topic ? 5 : 3) && !/^ (?:how (?:much|many)|show|list|give|when|who|where|what (?:are|has|have|was|were|is)) /.test(full)));
  const back = picked ? picked : !any && (pronoun || follow) ? ctx.on || null : null;
  const limit = / (?:top|largest|biggest|highest|smallest|lowest|first|last|latest|newest) (\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten) /.exec(full) || / (\d{1,2}|two|three|four|five|six|seven|eight|nine|ten) (?:largest|biggest|highest|smallest|lowest|latest|newest|most) /.exec(full);
  const on = any ? { ...named } : back ? { ...back } : {};
  return {
    text: raw, s, full, names, period, has, hasAny, content, on, named, any, pronoun, follow, back: !!back, picked: !!picked,
    limit: limit ? Number(NUMBERS[limit[1]] || limit[1]) : 0,
    howMany: / how many | (number|count) of /.test(full), who: / (who|whom|whose|which (person|manager|officer|member)) /.test(full), when: / (when|what date|which day|since when|until when|by when|deadline) /.test(full), why: / (why|how come|reasons?|causes?|caused|holding|holds|held|blocking|blocks|blocked|blocker|blockers|delaying|obstacles?|bottlenecks?|gone wrong|going wrong|went wrong) | (?:what|whats) (?:\w+ ){0,3}(?:waits?|waiting) for /.test(full), last: ctx.topic,
    /** Exactly one thing is named and nothing else is asked about it. */
    only: (any || !!back) && !content.length,
  };
}
