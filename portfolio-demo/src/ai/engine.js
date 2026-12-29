// The assistant's question engine for the project register: budgets, stages, dates, managers, sites, cash flow, risks.
// It reads a free question (typing mistakes, follow-ups, comparisons, amounts, periods), works the answer out from the
// demo's tables for the visitor's role, and says plainly when it can't. No language model is asked: every figure is added up here.
//
// How a question is read, in this order:
//   rephrase      other ways to say the same thing become the portal's words
//   readNames     projects, sites and managers named in it are found and taken out
//   asks          what is asked (released, overdue, who, when …), each taken out of the text in turn, so what is left is unknown
//   span, limits  periods ("next month", "since August") and amounts ("over 20K")
//   the turn before   "and at Hillview?", "who manages them?" go on with the last answer (the turns before are read again)
//   the answer    the first case that fits; a word nobody understood means: say so, never guess
// The other subjects (inventory, SAP, past projects, how-to …) are in topics.js and guide.js; ask.js decides who answers.
import { read as visibleRows } from "../demoPolicy.js";
import { STAGE, MONTHS, NUMBERS, STOP_WORDS, QUESTION_WORDS, GENERIC_WORDS, NO_PREFIX, isApproved, notBudgeted, sumOf, tableOf, wordsOf, sameWord, corrected,
  money, dayText, capital, listOf, clip, quoted, brandNow, rateNow, inVisitorWords, todayIso } from "./say.js";

/** What the portal's words mean ("What does recommended mean?"), the first office's short forms too. A name with ~ is only answered when the meaning is asked. */
export const TERMS = (() => {
  const words = {
    "su requested": "**Requested** is the amount a site asked for, before finance has looked at it.",
    "df recommended": "**Recommended** is the amount the finance director recommends after checking the request.",
    "df": "**Finance review** is the first step of the approval: the finance director checks what a site asked for. The amount that comes out of it is **recommended**.",
    "ed": "**Executive review** is the Executive Director's decision. It comes after the finance review.",
    "mt": "**Management review** is senior management's decision, the last step before a project is approved.",
    "pdd": "A **proposal** is the document in which a project is proposed. Without it, a project can't enter the approval.",
    "pcd": "**Handed over** means that a project is finished and its closing papers are in.",
    "bac": "**BAC** is the approved (sanctioned) budget of a project.",
    "eac": "**EAC** is the expected cost at the end: the approved budget (BAC) divided by the CPI.",
    "vac": "**VAC** is the approved budget less the expected cost at the end (BAC − EAC).",
    "earned value": "**Earned value** is what the work done so far is worth: the approved budget times the share that is complete.",
    "planned value": "**Planned value** is what the work due by today is worth: the approved budget times the share of the time that has passed.",
    "actual cost": "**Actual cost** is the money actually spent.",
    "carry forward": "**Carry forward** means a project of an earlier year that goes on in this one: what is left of its budget is carried into the new financial year.",
    "budget reduction": "**Budget reduction** is the amount requested less the amount finance recommended.",
    "capex": "**CAPEX** is capital expenditure: money for things that last, such as buildings, equipment and systems.",
    "pmo": "**PMO** is the project management office. It keeps the register, the approvals and the reports.",
    "cpi": {
      k: "cpi",
      t: "**CPI** is the Cost Performance Index: what the work done is worth against what it cost. 1 is on plan; below 1, more was spent than the work is worth."
    },
    "spi": {
      k: "spi",
      t: "**SPI** is the Schedule Performance Index: what the work done is worth against what was planned by today. 1 is on plan; below 1 is behind it."
    }
  };
  Object.assign(words, {
    "project charter": "A **project charter** is the document that formally starts a project: its goal, its scope, the budget and the project manager.",
    "~released": "**Released** is the part of a project's budget that has been made available to it so far.",
    "~paid": "**Paid** is what has been paid out of the released budget so far.",
    "~approved": "**Approved** is the budget a project gets at the end of the approval (BAC). Projects still under review have none yet."
  });
  for (const [other, word] of Object.entries({
    "charter": "project charter",
    "charters": "project charter",
    "project charters": "project charter",
    "~requested": "su requested",
    "~recommended": "df recommended",
    "~finance recommended": "df recommended",
    "~finance recommendation": "df recommended",
    "~recommendation": "df recommended",
    "~approved budget": "~approved",
    "~sanctioned budget": "~approved",
    "~spent": "~paid",
    "su": "su requested",
    "su request": "su requested",
    "su requests": "su requested",
    "df recommendation": "df recommended",
    "df recommend": "df recommended",
    "df review": "df",
    "finance review": "df",
    "financial review": "df",
    "finance review stage": "df",
    "executive review": "ed",
    "executive review stage": "ed",
    "management review": "mt",
    "management review stage": "mt",
    "director finance": "df",
    "ed review": "ed",
    "executive director": "ed",
    "mt review": "mt",
    "managing trustee": "mt",
    "pdds": "pdd",
    "pdd submitted": "pdd",
    "pdd not submitted": "pdd",
    "pcds": "pcd",
    "project closing document": "pcd",
    "bac sanctioned": "bac",
    "sanctioned": "bac",
    "ev": "earned value",
    "pv": "planned value",
    "ac": "actual cost",
    "carried forward": "carry forward",
    "carry forwards": "carry forward",
    "budget reductions": "budget reduction",
    "capital expenditure": "capex",
    "project management office": "pmo",
    "cost performance index": "cpi",
    "schedule performance index": "spi"
  })) words[other] = words[word];
  return words;
})();
/** What can be asked about, and which of it each kind of answer covers: an answer that leaves out what was asked is not given. */
const ASPECTS = "rel paid unpaid left req rec money who where stage begin end when plan cash small big long prog share health news risk prioq".split(" ");
const ANSWERS_ASPECT = Object.fromEntries(Object.entries({
  "open risks": "risk stage who big",
  "cash-flow plan": "cash plan paid money big",
  "updates": "news",
  "changes of stage": "news stage",
  "planned dates": "begin end when plan money stage where",
  "project managers": "who money big rec req rel paid",
  "sites": "where money rel rec req paid big",
  "projects that need attention": "stage health where risk",
  "past their planned finish": "end plan stage where",
  "behind their plan": "end plan stage prog where",
  "over budget": "money stage where",
  "within budget": "money stage where",
  "progress": "prog stage end big small where",
  "payments made": "paid money rel share big",
  "budget released": "rel money big share rec req",
  "still to be released": "left rel money",
  "left to spend": "unpaid money left rel",
  "largest projects": "big money who rec stage where",
  "smallest projects": "small money who rec stage where",
  "approved budget": "money rec share",
  "amount requested": "req money rec big",
  "where the portfolio stands": "stage money rec health where",
  "projects": "money stage rec where",
  "investment projects": "money stage rec where",
  "portfolio totals": "money rec stage",
  "health": "health money big stage end",
  "performance": "health small big stage",
  "projects by priority": "prioq money rec stage",
  "share": "share rel paid rec req money"
}).map(([words, t]) => [words, t.split(" ")]));
/** What a payment counts as in every total: the amount paid out, after the tax that is kept back. */
const paidOut = (y) => Number(y.net ?? y.gross) || 0;
/** The one figure an answer is about, for the card above it. */
const saidFigure = (label, value, scope) => value == null ? null : {
  value: String(value),
  label,
  scope: scope[0].toUpperCase() + scope.slice(1),
  kind: /risk/.test(label) ? "risk" : /finish|overdue/.test(label) ? "schedule" : /^\D{0,5}[\d.,]+[KMB]$/.test(value) ? "money" : "count"
};
/** Other ways to say the same thing, in the words the engine knows. The order matters: one rewrite prepares the next. */
function rephrase(text, body, me) {
  const rules = [
    [/^\W*(?:(?:ok|okay|so|well|hmm|great|cool|nice|perfect|wow|alright|right|good|yes|thanks|thank you)\W+)*(?:and|but|also)\b\W*/i, ""],
    [/\b(second|2nd|third|3rd) (?=(?:largest|biggest|smallest|cheapest|highest|lowest|most expensive)\b)/gi, (h, b) => /^[s2]/i.test(b) ? "2 " : "3 "],
    [/\bsu (?=request)/gi, ""],
    [/\bbut\b/gi, "and"],
    [/\bexpected\b/gi, "planned"],
    [/\bexpect(?= to\b)/gi, "plan"],
    [/\b(plan|planned|need|have) to (?:pay|be paid)\b/gi, "$1 to spend"],
    [/\bdelivers?\b/gi, "finish"],
    [/\bworking on\b/gi, "managing"],
    [/\b(do|will|shall|should|must) we (?:have to |need to )?pay\b/gi, "$1 we spend"],
    [/\bwhat (?:happens|will happen) (?=(?:in |during )?(?:next|january|february|march|april|may|june|july|august|september|october|november|december)\b)/gi, "what is planned "],
    [/\b(are we|is (?:the |our )?(?:portfolio|programme|program))((?: (?:still|currently|now|all))?) (?:on|within|under|in|inside) (?:the |our )?budget\b/gi, "$1$2 on schedule"],
    [/\bdid we (?:finish|complete|close) (?=last (?:fiscal |financial )?year\b)/gi, "were closed "],
    [/\b(released|paid) by (?:the )?finance(?: department| team)?\b/gi, "$1"],
    [/\b(has|have|had|did|does) (?:the )?finance(?: department| team)? (?=(?:already )?(?:releas|paid|pay\b))/gi, "$1 "],
    [/\b(?:executive|management|financial|finance) (?:summary|overview|report|status|picture|position|figures?|numbers?|situation|snapshot|update)\b|\b(?:the )?(?:financials|finances)\b/gi, "overview"],
    [/\b(?:financial|finance|budget) (?=(?:health|performance)\b)/gi, ""],
    [/\b(by|before|until|till) (?:the )?end of (?:the |this )month\b/gi, "by this month"],
    [new RegExp(`\\b(?:by|before|until|till) (?:the )?end of (?=(?:the )?(?:next (?:month|week|year)|this week|20\\d\\d|${MONTHS.map((h, b) => h + "|" + h.slice(0, 3) + (b === 8 ? "|sept" : "")).join("|")})\\b)`, "gi"), "by "],
    [/\bdid (?:we|they|you|the pmo) (pay|release|approve|request)\b/gi, (h, b) => "was " + (b === "pay" ? "paid" : b.toLowerCase() + (/e$/i.test(b) ? "d" : "ed"))],
    [/\bran\b/gi, "managed"],
    [/\bexam (?=halls?\b)/gi, "examination "],
    [/\b(?:the )?(?:big|bigger|overall|whole|general) picture\b/gi, "overview"],
    [/\bshould (?=(?:(?:i|we) )?(?:be )?(?:worr|concern))/gi, ""],
    [/\bwhere are we(?: (?:at|now|today|currently|right now))*(?: (?:with|on) (?:the |our |all )?(?:budgets?|money|finances?|projects?|portfolio|programme|everything|things))?(?=\W*$)/gi, "where do we stand overall"],
    [/\bhow much(?: money| budget)? is (?:involved|at stake)\b/gi, "how much money is that"],
    [/\bmost work\b/gi, "most projects"],
    [/^\W*(?:and )?(?:which|what|at which|on which) (sites?|campus(?:es)?|locations?)(?: (?:are )?(?:affected|involved|concerned))?\W*$/i, (h, b) => (body?.history || []).length ? "which sites are they at?" : h],
    [/\bhow much(?: money| budget)? are we talking about\b/gi, "how much money is that"],
    [/\bwhat else (?=(?:do|does|did|is|are)\b)/gi, "what "],
    [/\b(?:what|how much) (?:have|has|did) (.{2,50}?) costs?(?: us)? (?:so far|to date|until now|up to now)\b/gi, "how much was paid on $1"],
    [/\bwhat (?:is|was) the cost(?: (?:of|for) (.{2,50}?))? (?:so far|to date|until now|up to now)\b/gi, (h, b) => "how much was paid" + (b ? " on " + b : "")],
    [/\bhow(?:['’]s| is| are) (.{2,60}?) (?:going|getting on|coming along|coming on|progressing)\b(?= so far| now| today|\W*$)/gi, (h, b) => /^(?:it|things|everything|we|that|this)$/i.test(b) && !(body?.history || []).length ? "how are we doing" : "how is " + b.replace(/^things$/i, "it") + " doing"],
    [/\bhow much(?: money| budget| funds?| funding)? do we still have\b(?: left)?/gi, "how much is left"],
    [/\bhow much (?:money|budget|funds?|funding|cash) did (?:we|they|the projects?|the portfolio) (?:get|receive)\b/gi, "how much was released"],
    [/\bhow much (?:money|budget|funds?|funding|cash) did (.{2,50}?) (?:get|receive)\b/gi, "how much was released on $1"],
    [/\b(?:got|gets?|received?|receives) (?:any |some |their |its |new )?(?:money|funds?|funding|cash)\b/gi, "got budget released"],
    [/\b(?:got|gets?|received?|receives) the most (?:money|funds?|funding|cash|budget)\b/gi, "has the most released"],
    [/^\s*(?:hi|hey|hello|hiya|good (?:morning|afternoon|evening|day)) there\b[,!. ]*/i, "hello "],
    [/^\s*(?:cool|great|nice|perfect|wow|alright|right|good|thanks|thank you)\s*[,.!]+\s*(?=[a-z])/i, ""],
    [/^\s*(?:(?:that(?:'|’)?s |that is |very |so |oh )*(?:great|cool|nice|perfect|wow|awesome|excellent|super|amazing|brilliant|impressive|good job|well done)|thank you(?: so much| very much)?|thx|cheers|bye|goodbye|yes|no|yep|nope|sure)[!. ]*$/i, "thanks"],
    [/^\s*(?:please |can you |could you )*(?:prepare|write|make|create|draft|produce)(?: me)? (?:a |an |the )?((?:(?:short|quick|brief|status|portfolio) )*(?:summary|overview|update))\b/i, "give me a $1"],
    [/\b(summary|overview|update|status|highlights|brief)((?: of| on)?[^?]{0,40}?) (?:for|to) (?:the |my |our )?(?:board(?: meeting| members)?|management(?: team| meeting)?|trustees|chairman|chair|chairperson|ceo|cfo|director|executives|boss|meeting|(?:steering )?committee|stakeholders|leadership(?: team)?)(?= ?[?.!]*$)/i, "$1$2"],
    [/\b(?:red|critical|problematic|problem) projects\b/gi, "projects at risk"],
    [/\bwho (?:owns|is the owner of) (?!.*\brisks?\b)/gi, "who manages "],
    [/\b(?:still )?without (?:an? |any |the )?approval\b(?! (?:from|by|of|at))/gi, "not approved yet"],
    [/\b(?:(?:still )?(?:needs?|need|require[sd]?|awaiting|awaits?|waiting for|pending|with(?:out)?) )(?:the |an? |my |our )?(?:(?:approval|approving|sign[- ]?off|decision|review) (?:from|by|of|with|at) (?:the )?)(?:(executive director|executives?|ed)|(finance(?: department| team| director)?|director(?: of)? finance|df)|(management(?: team)?|senior management|the board|board|mt))\b/gi, (t10, r10, n10) => `at ${r10 ? "executive" : n10 ? "finance" : "management"} review`],
    [/\b(?:still )?needs? (?:my |our |your |an? |to be )?(?:approval|approving|approved|sign[- ]?off)\b(?! (?:this|last|next|in|by)\b)/gi, "waiting for approval"],
    [/\b(?:the )?(?:budget )?utili[sz]ation(?: rate)?(?: of the budget)?\b/gi, "percentage of the approved budget paid"],
    [/\b(budget|money|funds?)( (?:has|have) (?:already )?been| is| are| was) (?:already )?used\b/gi, "$1$2 paid"],
    [/\bhow much (?:did|has|have|was) (?:the )?finance(?: department| team)? (?:cut|reduced?|trim(?:med)?|taken? off)(?: from)?(?: the| all)?(?: requests?| requested amounts?| budgets?)?\b/gi, "what is the budget reduction amount"],
    [/\b(?:nearly|almost|close to being|close to) (?:finished|done|complete[d]?|completion|ready)\b/gi, "more than 80% complete"],
    [/\b(less|more) than half(?:way)? (?:done|finished|completed?|through|ready)\b/gi, "$1 than 50% complete"],
    [/\b(?:give|show|tell)(?: me)? (?:all )?(?:the )?(?:key )?(?:numbers|figures|facts|kpis?) (?:for|of|on|about)\b/gi, "show me"],
    [/\bleft over\b/gi, "left"],
    [/\bproposals (?:(?:have we|did we|we have|we) (?:received?|get|got)|(?:(?:have|has|had) been |were )?received)(?: so far| already)?\b/gi, "proposals have been submitted"],
    [/\bhow much (?:is|was|has been|have we) invested in\b/gi, "what is the budget of"],
    [/\b(?:what|how much) (?:do|will) we (?:need|have) to (?:pay|spend)\b/gi, "how much will be paid"],
    [/^\W*(?:what(?:'|’)?s |what is )?(?:the )?(?:(?:grand |overall )?total(?: amount)?(?: of)?(?: the)? approved|approved(?: in)? total|total approvals)\b(?! (?:project|budget|amount|request))/i, "approved budget"],
    [/\b(?:(?:spend(?:ing)?|cash ?flows?|cash|budget|financial|finance|payments?|cost) )?forecasts?\b(?! (?:to|at))/gi, "cash flow plan"],
    [/\bprojects (?:that |which )?(?:are|is|flagged|marked|in|on)(?: currently| now)? (?:(?:the |in the |in )?red|(?:the )?(?:most )?critical|problematic)\b(?! risks?\b| path\b)/gi, "projects are at risk"],
    [/\bgreen projects\b/gi, "projects on track"],
    [/\bprojects (?:that |which )?(?:are|flagged|marked|in)(?: currently| now)? (?:the |in the |in )?green\b/gi, "projects are on track"],
    [/^(.*)$/s, h => /\b(?:january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec|months?|weeks?|years?|quarters?|today|yesterday|since|before|after|20\d\d)\b/i.test(h) ? h : h.replace(/\b((?:how many|which|what)(?: of (?:the |my |our |all )*)?[^?,;.]{0,60}?(?:projects?|of them|of those|of these|ones)(?: (?:at|in|of|managed by) [^?,;.]{2,40}?)?) (?:have had|have|has|had|got|received|with)(?: already| now| had| got)*(?: any| some| a| their| its)? (?:budgets? released|released budgets?|released money|money released)(?: so far| already)?(?= ?\??$| (?:at|in) )/i, "$1 with released budget").replace(/\b((?:how many|which|what)(?: of (?:the |my |our |all )*)?[^?,;.]{0,60}?(?:projects?|of them|of those|of these|ones)(?: (?:at|in|of|managed by) [^?,;.]{2,40}?)?) (?:(?:have had|have|has|had|got|received|made|with)(?: already| now| had| made)*(?: any| some| a)? payments?(?: made)?|(?:have|has|had|were|are|got)(?: already)?(?: been)? paid|(?:have |has |had )?(?:already )?spent (?:any |some )?money)(?: so far| already)?(?= ?\??$| (?:at|in) )/i, "$1 with payments made")],
    [/^\W*(?:which|what)(?: projects?)? am i (?:responsible for|in charge of|assigned to|managing|running|leading|handling)\b/i, h => me.role === "project_manager" ? "show me my projects" : h],
    [/^\W*(?:please )?(?:(?:show|list|name|give)(?: me)?|(?:what|which) are) all (?:of )?(?:the |our |your )?(sites|campuses|locations)\W*$/i, "list the $1"],
    [/\b(not|neither) (?:yet )?approved (?:or|nor|and not|and) closed\b/gi, "not approved"],
    [/\bassigned to (?!(?:a|an|any|the|no|which|whom|what|who|me|us|it|them|anyone|anybody|nobody|someone|project|manager)\b)/gi, "managed by "],
    [/^\W*(?:(?:which|what)(?: projects?)? (?:do|did) i (?:manage|have|run|lead|own|handle|look after)|(?:which|what) (?:projects? )?(?:are|is) (?:mine|my projects?|(?:managed by|assigned to) me)|my projects)\b/i, h => me.role === "project_manager" ? "show me my projects" : h],
    [/\bdo i (?:manage|run|lead|own|handle)\b/gi, h => me.role === "project_manager" ? "do i have" : h],
  ];
  return rules.reduce((s, [from, to]) => s.replace(from, to), text);
}

/**
 * One turn of the conversation. body = { question, history: [{ role, content }] }, me = the signed-in person, tables = the demo's data.
 * replay = true: only read the question (for the turn after it), don't write the answer.
 * → { answer, headline, used, kind, ids } or, when it can't, { answer, fallback: true, subj }.
 */
export function answer(body, me, tables, replay) {
  const addsOn = /^\W*(?:(?:ok|okay|so|well|hmm|great|cool|nice|perfect|wow|alright|right|good|yes|thanks|thank you)\W+)*(?:and|but|also)\b\W*/i.test(String(body?.question || "")),
    question = rephrase(String(body?.question || "").trim(), body, me),
    isManager = me.role === "project_manager",
    scopeText = isManager ? "your assigned projects" : "the whole capital portfolio",
    visible = visibleRows("projects", tables.projects || [], tables, me),
    capex = visible.filter(h => h.portfolio === "capex"),
    nth = (h => h ? /^[s2]/i.test(h[1]) ? 2 : 3 : 0)(/\b(second|2nd|third|3rd) (?=(?:largest|biggest|smallest|cheapest|highest|lowest|most expensive)\b)/i.exec(String(body?.question || ""))),
    BRAND = brandNow(),
    RATE = rateNow(),
    today = todayIso(),
    note = h => {
      basis.kind = h;
      return true;
    },
    basis = {
      demo: true,
      projects: capex.length
    },
    sortedBy = {},
    tagBox = {},
    tagsNow = () => (tagBox.t || []).filter(Boolean),
    // h = how the question was read, b = the answer, y = its one figure, k = the kind of answer, w = the scope in words, z = 0: no scope
    readAs = (h, w, z) => h + (z || w === 0 || w === void 0 && !isManager && tagsNow().some(v => /^(?:not )?managed by /.test(v) || /^(?:not )?at /.test(v) && visible.some(x => x.campus && v.includes(x.campus))) ? "" : ", " + (w || scopeText)),
    say = (h, b, y, k, w, z) => z === void 0 && ANSWERS_ASPECT[k] && ASPECTS.some(v => asks[v] && !(v === "stage" && asks[v] === true) && !(v === "where" && found.site.size) && !(v === "who" && found.man.size) && !ANSWERS_ASPECT[k].includes(v)) ? cant("I can't answer that one.") : (note(k), {
      kind: k,
      read: readAs(h, w, z),
      body: b,
      ids: (tagBox.picked?.() || []).map(v => v.id),
      tags: tagsNow(),
      onward: goesOn,
      answer: `*Read as: ${readAs(h, w, z)}.*
${b}${goesOn ? "\n\n*This goes on with the question before. For all projects, add “overall”.*" : ""}`,
      headline: y == null ? null : ((v, x) => saidFigure(v, y, x.length && !z && (w === void 0 || asks.inv) ? v === h || !tagsNow().length ? "from " + (asks.inv ? "the investment projects" : scopeText) : (asks.inv ? "investment " : "") + "projects " + tagsNow().join(" ") : w || scopeText))(h.length < 58 && !z ? h : k === "share" && !z ? h.split(", ")[0] : k, found.full.length > 1 && !tagsNow().length ? ["x"] : tagsNow()),
      used: basis
    }),
    projectTable = (h, b) => h.length ? tableOf(["Project", inVisitorWords("Campus"), "Stage", "Finance recommended"], h.map(y => [y.name, y.campus || "—", STAGE[y.workflow_stage] || y.workflow_stage, money(y.df_recommended_amount)])) : isManager ? "_None of your assigned projects._" : "_None._",
    cant = h => (note("not understood"), {
      answer: (h ? h + "\n\n" : "") + `In this demo I answer questions like these (every figure is worked out from the demo's data, for your role):
- Where do we stand overall?
- How much has been released?
- Which projects are overdue?
- Which projects are at management review?
- What does recommended mean?
` + (isManager ? `- What stage are my projects at?
` : `- Which projects are over budget?
${exampleLine("Solar Rooftop Phase 2", h10 => assignments.some(b => b.project_id === h10.id), "Who manages ")}${(tables.project_cashflows || []).some(h10 => +h10.amount && String(h10.month).startsWith("2026-11") && capex.some(b => b.id === h10.project_id)) ? `- What is planned for November?
` : ""}- Which projects have no project manager?
${exampleLine("the Clinical Skills Lab", h10 => (tables.project_risks_scored || []).some(b => b.project_id === h10.id && b.status !== "closed"), "What are the risks on ")}- Top 5 projects
`) + `
In your own portal the assistant understands free questions in plain English (or another language) and still computes every figure in code, never by the AI.`,
      why: h || "",
      unknown: tagBox.odd?.() || [],
      ids: (tagBox.picked && tagBox.named?.() ? tagBox.picked() : []).map(v => v.id),
      headline: null,
      used: null,
      fallback: true,
      subj: subjectKind()
    }),
    exampleLine = (h, b, y) => {
      const v = wordsOf(h).filter(w => w !== "the"),
        x = capex.some(w => v.every(z => wordsOf(w.name).includes(z))) ? h : capex.find(b)?.name;
      return x ? `- ${y}${x}?
` : "";
    };
  let goesOn = false,
    subjectKind = () => "set";
  const aboutDemo = (h => /^(?:(?:is|are|was|were|do|does) .{0,40}\b(?:real|fictional|fictitious|fake|invented|made up|genuine|dummy|sample|test|demo)(?: (?:data|figures?|numbers?|projects?|company|companies|organi[sz]ations?|people|names?|money|amounts?|portal|client|clients))?|where (?:does|do|did|is|are) (?:this|the|your|all this|these|all the) (?:data|figures|numbers) (?:come )?from)$/.test(h) ? "This is a demo: the organisation, people, projects and figures it starts with are all fictional." : /^(?:are you|is this|is it|am i (?:talking|speaking|chatting) (?:to|with)) (?:really |just |only )?(?:an? |some )?(?:real |actual )?(?:ai|bot|robot|chatbot|chat bot|chatgpt|gpt|claude|gemini|copilot|human|person|machine|llm|language model)\b|^(?:do you|does this|does it|is this|are you) (?:use|using|run on|running on|based on|powered by) (?:an? )?(?:ai|llm|chatgpt|gpt|claude|gemini|openai|language model)\b|^(?:which|what) (?:ai|model|llm)\b|^(?:who|what) are you$|^how do you work$/.test(h) ? "I am the assistant of this demo. Here I follow fixed rules and work out every figure from the demo's data; no AI service is asked.\n\nIn your own portal the assistant understands free questions in plain English (or another language) and still computes every figure in code, never by the AI." : /^who (?:has |have )?(?:made|built|build|created?|developed|designed|programmed|coded|wrote) (?:this|it|you|the)(?: (?:portal|demo|app|application|tool|system|software|site|website|page|assistant|thing|chatbot))?$/.test(h) && !/^who \w+ the$/.test(h) ? "This demo was made by Abdullah Azhar. The data it starts with is fictional." : /^(?:is|are|will) (?:my|our) (?:data|information|files?|excel|spreadsheets?|figures|numbers|projects)(?: \w+){0,2} (?:safe|secure|private|confidential|stored|saved|shared|uploaded|sent)\b|^(?:is|are) (?:my|our) (?:data|information|files?|excel|spreadsheets?|figures|numbers) (?:safe|secure|private|confidential|stored|saved|shared|uploaded|sent)\b|^where (?:is|are|will) (?:my|our|the) (?:data|information|files?)(?: be)? (?:stored|saved|kept|sent|go)\b|^(?:do|does|will|can) (?:you|this|it|the demo|the portal|anyone|others?|other people) (?:save|store|keep|share|track|upload|see|send|collect|read) (?:my|our|any) (?:data|files?|information|figures|numbers|excel|spreadsheets?)\b/.test(h) ? "What you change or import in this demo stays in this browser. The demo records anonymous usage (pages and steps viewed) to improve it; no personal data is collected." : /^(?:(?:please|can you|could you|would you|will you|i want to|i want you to|i would like to|id like to|i need to|let us|lets|how (?:do|can) i|how to) )*(?:change|set|update|edit|modify|correct|approve|reject|delete|remove|add|create|insert|assign|reassign|send|e ?mail|export|download|print|archive|rename|upload|import) (?!(?:me |us )?(?:on|about|up|them up|for|of|risks?|to|it all up)\b)(?!.*\b(?:summary|overview)\b)/.test(h) ? "I only answer questions here: I can't change, send, import or export anything. What the demo can do, you do on its pages, for example on Projects." : "")(String(body?.question || "").toLowerCase().replace(/[\u2019'`]/g, "").replace(/[^a-z0-9]+/g, " ").trim());
  if (aboutDemo) return replay ? {
    gloss: true
  } : (note("about the demo"), {
    answer: aboutDemo,
    headline: null,
    used: null
  });
  const places = [...new Set([...(tables.campuses || []).map(h => h.name), ...visible.map(h => h.campus)].filter(Boolean))],
    managers = (tables.user_profiles || []).filter(h => h.role === "project_manager" && h.full_name),
    assignments = visibleRows("project_assignments", tables.project_assignments || [], tables, me),
    nameKeys = (h, b, y) => [...new Set([y, inVisitorWords(y)])].map(v => ({
      kind: h,
      ref: b,
      k: wordsOf(v)
    })).filter(v => v.k.length),
    knownNames = [...places.flatMap(h => nameKeys("site", h, h)), ...managers.flatMap(h => nameKeys("person", h, h.full_name)), ...visible.flatMap(h => nameKeys("project", h, h.name))],
    labelWords = new Set(wordsOf(inVisitorWords("Project Manager") + " " + inVisitorWords("Campus") + " " + inVisitorWords("Campuses"))),
    nameWords = new Set(knownNames.flatMap(h => h.k).filter(h => !STOP_WORDS.has(h))),
    joinedWords = {
      overbudget: ["over", "budget"],
      ontime: ["on", "time"],
      cashflow: ["cash", "flow"],
      cashflows: ["cash", "flow"]
    };
  for (const h of visible) for (const b of String(h.name).match(/[A-Za-z]+-[A-Za-z]+/g) || []) joinedWords[b.replace("-", "").toLowerCase()] = b.toLowerCase().split("-");
  const readNames = text => {
      let raw = String(text).toLowerCase().replace(new RegExp(`\\b${BRAND.currency}\\b|${{
        USD: "us\\$|\\$|\\bdollars?\\b",
        EUR: "€|\\beuros?\\b",
        SAR: "\\b(?:saudi )?riyals?\\b",
        GBP: "£|\\bpounds?\\b",
        AED: "\\bdirhams?\\b",
        PKR: "₨|\\brupees?\\b"
      }[BRAND.currency] || "£"}`, "gi"), " ");
      const F10 = {
        full: [],
        part: [],
        grp: [],
        site: new Set(),
        man: new Set(),
        odd: []
      };
      for (const h of visible) {
        const b = String(h.code || "").toLowerCase();
        if (b.length > 5 && raw.includes(b)) {
          F10.full.push(h);
          raw = raw.replace(b, " ");
        } else if (b.length > 1 && b.length < 6 && /[a-z]/.test(b) && /\d/.test(b)) {
          const y = new RegExp("(^|[^a-z0-9-])" + b.replace(/[^a-z0-9]/g, "\\$&") + "(?![a-z0-9-])");
          y.test(raw) && (F10.full.push(h), raw = raw.replace(y, "$1 "));
        }
      }
      let W = wordsOf(raw).flatMap(h => joinedWords[h] || [h]);
      const plain = h => STOP_WORDS.has(h) || QUESTION_WORDS.has(h) || h in NUMBERS || /^\d+$/.test(h) || [...nameWords].some(b => sameWord(b, h));
      W = W.map(h => plain(h) || MONTHS.includes(h) ? h : corrected(h, QUESTION_WORDS, 5) || corrected(h, nameWords, W.some(b => b !== h && nameWords.has(b) && !QUESTION_WORDS.has(b)) ? 5 : 6) || h);
      const used = W.map(() => false);
      for (;;) {
        let best2 = null;
        for (const c10 of knownNames) for (let x10 = 0; x10 < W.length; x10++) for (let y = 0; y < c10.k.length; y++) {
          let m10 = 0;
          while (x10 + m10 < W.length && y + m10 < c10.k.length && !used[x10 + m10] && sameWord(W[x10 + m10], c10.k[y + m10])) m10++;
          while (m10 && STOP_WORDS.has(W[x10 + m10 - 1]) && m10 < c10.k.length && !(W[x10 + m10 - 1] === "a" && /^(block|phase|wing|unit|hall|lab|tower|zone)$/.test(W[x10 + m10 - 2]))) m10--;
          if (!m10 || STOP_WORDS.has(W[x10]) && m10 < c10.k.length) continue;
          const all3 = m10 === c10.k.length,
            own = W.slice(x10, x10 + m10).some(v => !STOP_WORDS.has(v) && !QUESTION_WORDS.has(v) && !labelWords.has(v) && !/^\d+$/.test(v));
          if ((all3 && (m10 > 1 || own) || m10 > 1 && own && c10.kind === "project") && (!best2 || m10 > best2.m || m10 === best2.m && all3 && !best2.all)) best2 = {
            c: c10,
            x: x10,
            m: m10,
            all: all3
          };
        }
        if (!best2) break;
        const {
          c,
          x,
          m,
          all: all2
        } = best2;
        for (let v = x; v < x + m; v++) used[v] = c.kind;
        c.kind === "site" ? F10.site.add(c.ref) : c.kind === "person" ? F10.man.add(c.ref.id) : all2 ? F10.full.push(...visible.filter(h => !F10.full.includes(h) && nameKeys("project", h, h.name).some(v => v.k.join(" ") === c.k.join(" ")))) : (F10.part.push(...W.slice(x, x + m)), F10.grp.push(W.slice(x, x + m)));
      }
      W = W.map((h, b) => h === "may" && !used[b] && (/^(in|for|during|by|of|until|before|after|since|and|or|this|next|last)$/.test(W[b - 1] || "") || /^20\d\d$/.test(W[b + 1] || "")) ? "mayy" : h);
      let Z = 1;
      F10.at = [];
      F10.q = ` ${W.map((h, b) => {
        const y = used[b] ? "·" : h;
        used[b] && F10.at.push({
          g: used[b],
          s: Z,
          e: Z + 1
        });
        Z += y.length + 1;
        return y;
      }).join(" ")} `;
      let b02 = 1;
      F10.w = W.map((h, b) => {
        const y = used[b] ? 1 : h.length,
          v = {
            t: h === "mayy" ? "may" : h,
            s: b02,
            e: b02 + y
          };
        b02 += y + 1;
        return v;
      });
      return F10;
    },
    found = readNames(question);
  const plainWords = wordsOf(String(body?.question || "").replace(/\b(?:in|on) (?:the|this|your) (?:portal|demo|system|screen|dashboard|page)\b/gi, "")),
    term = (k => {
      if (!plainWords.some(h10 => /^(mean|means|meant|meaning|stand|stands|explain|define|definition|difference)$/.test(h10))) return TERMS[k];
      const h = /^difference(?: between)? (requested|recommended|approved|released|paid|spent) (requested|recommended|approved|released|paid|spent)$/.exec(k);
      return h && h[1] !== h[2] ? TERMS["~" + h[1]] + " " + TERMS["~" + h[2]] : TERMS[k] || TERMS["~" + k];
    })(plainWords.filter(h => !/^(what|whats|which|is|are|does|do|did|the|a|an|of|this|that|it|mean|means|meant|meaning|stand|stands|for|explain|define|definition|term|terms|word|words|abbreviation|abbreviations|acronym|short|long|form|plain|simple|english|please|and|you|can|could|tell|me|by|full|exactly|portal|demo|s)$/.test(h)).join(" "));
  const actualCostFollowUp = /\bthe actual costs?\b/i.test(String(body?.question || "")) && (body?.history || []).length > 0;
  if (replay && term && !actualCostFollowUp) return {
    gloss: true
  };
  if (term && !actualCostFollowUp && plainWords.some(h => /^(what|whats|explain|define|definition|meaning|mean|means|meant|stand|stands|abbreviation|acronym)$/.test(h))) {
    const h = visibleRows("portfolio_dashboard", tables.portfolio_dashboard || [], tables, me)[0] || {},
      b = term.k && h["portfolio_" + term.k];
    return note("terms"), {
      answer: `*Read as: a word of the portal.*
${term.t || term}${b == null || b === false || b === void 0 ? "" : ` ${isManager ? "Your projects stand" : "The portfolio stands"} at **${b}**.`}`,
      headline: null,
      used: null
    };
  }
  let rest = found.q,
    spot = [...rest].map((h, b) => b),
    twice = false,
    markKind = "what";
  const asked = rest,
    marks = [...found.at],
    cut = y => {
      const b = y.index,
        v = y[0].length;
      marks.push({
        g: markKind,
        s: spot[b],
        e: spot[b + v - 1] + 1
      });
      spot = [...spot.slice(0, b), spot[b], ...spot.slice(b + v)];
      rest = rest.slice(0, b) + " " + rest.slice(b + v);
    },
    takeAll = h => {
      const b = [];
      markKind = "what";
      for (let y; y = h.exec(rest);) {
        b.push(y[0].trim());
        cut(y);
      }
      return b.length ? b : null;
    },
    take = (h, g, one2) => {
      let b = null;
      markKind = g || "what";
      for (let y; y = h.exec(rest);) {
        one2 && b && b[0].trim() !== y[0].trim() && (twice = true);
        b ??= y;
        cut(y);
      }
      return b;
    },
    ARTICLE = "(?:the |their |its |his |her |a |an |any |my |our )?",
    MANAGER_WORD = "(?:project )?(?:managers?|pms?|leads?|engineers?(?: in charge)?|owners?)",
    wholeWords = h => new RegExp(`\\b(?:${h})\\b`);
  const APPROVER = "(?:the )?(?:senior )?(?:director finance|finance(?: director| department| team)?|executive(?: director)?|managing trustees?|trustees?|management|df|ed|mt)",
    carriedForward = take(wholeWords("carr(?:y|ied|ying) ?(?:forward|over)s?(?: from (?:the )?(?:last|previous|past|prior) (?:fiscal |financial )?years?)?|carryforwards?")),
    yearEnd = take(/\b(?:by|before|until|till) (?:the )?(?:end of (?:the |this )?year|year end|year s end)\b/, "span"),
    past = take(wholeWords("(?:past|old|older|previous|earlier|prior) (?:projects?|years?|fiscal years?|financial years?)|last (?:fiscal |financial )?year")),
    thisYear = take(/\b(?:(?:this|the|current|for) )*(?:fy|fiscal year|financial year)(?: ?(?:20)?26)?(?: (?:20)?27)?\b/),
    notManagedBy = take(/\bnot (?:(?:yet|currently|being|been) )*(?:managed|led|run|owned|handled|assigned) (?:by|to) (?!(?:any|anyone|anybody|nobody|a|an|the|its|their|some) )/, "person"),
    notAt = take(/\bnot (?:(?:located|based|situated) )?(?:at|in) (?=(?:the )?·)|\b(?:outside|other than|apart from|except(?: for)?|excluding)(?: at| in| the)* (?=·)/, "site") || take(new RegExp(`\\b(?:not (?:(?:located|based|situated) )?(?:at|in)|outside|except(?: for)?|excluding)(?: at| in)?(?: the)? (?=(?:${places.flatMap(v => wordsOf(v)).filter(v => v.length > 3 && !STOP_WORDS.has(v)).join("|")}) )`), "site"),
    waitingAt = take(/\b(?:waiting|awaiting|wait|pending|sitting|stuck)(?: for| at| with| on| in)?(?= (?:the )?(?:senior )?(?:executive|finance|management|managing trustee|trustees?|ed|mt|df)\b)|\b(?:being|are|is)(?: currently| now| being)* (?:reviewed|checked) by(?= (?:the )?(?:senior )?(?:executive|finance|management|managing trustee|trustees?|ed|mt|df)\b)/),
    recommended = take(wholeWords("(?:finance |df |director finance )?recommend(?:ed|ation|ations|s)?(?: (?:(?:amounts?|budgets?) )?(?:(?:for|at|on) (?:the )?· )?(?:by|from|of) (?:the )?(?:director )?(?:finance|df)(?: director| department| team)?)?")),
    byApprover = take(wholeWords(`(?:approved|signed off|cleared|passed|accepted|endorsed|agreed|released|reviewed|checked|paid|requested|submitted|rejected|returned) by ${APPROVER}|${APPROVER} (?:(?:has|have|had|already) )*(?:approved?|approves|signed off|cleared|passed|accepted|rejected|released|paid)`)),
    progressLimit = (h => h && {
      up: /more|over|above|least/.test(h[1]),
      eq: /least|most/.test(h[1]),
      v: +h[2]
    })(take(/\b(more|over|above|less|under|below|at least|at most)(?: than)? (\d{1,3}) (?:percent )?(?:complete|completed|done|finished|progress)\b/, "what", 1)),
    reviewStage = waitingAt || / (?:at|in|with|under) (?:the )?(?:senior )?(?:director )?(?:finance|executive|management|managing trustees?|trustees?|df|ed|mt) | (?:finance|executive|management|trustees?|director|df|ed|mt) (?:reviews?|stage|approval) /.test(rest),
    asks = {
      past,
      by: byApprover,
      avg: take(wholeWords("(?:on )?average(?: project)?(?: sizes?)?")),
      norisk: take(wholeWords("(?:no|without|not have|not got) (?:(?:any|open|recorded|known) )*risks?"), "cond"),
      help: take(wholeWords("help|who are you|what are you|how do(?:es)? (?:you|this) work|what can (?:you|i|it|(?:this|the) (?:portal|demo|system)) (?:do|ask)|what do you know")),
      hold: take(wholeWords("(?:put |are |is )?on hold|hold|paused?|suspended|stopped|stalled|frozen|cancell?ed|abandoned|rejected|declined|refused|dropped")),
      noman: take(wholeWords(`(?:no|without|not have|not got|missing|lack|lacks|lacking|need|needs|needing) ${ARTICLE}${MANAGER_WORD}|unassigned|not (?:yet )?(?:been )?assigned(?: to)? ?(?:${ARTICLE}${MANAGER_WORD}|anyone|anybody)?|not managed(?: by (?:anyone|anybody))?|managed by (?:nobody|no one)`), "cond"),
      hasman: take(wholeWords(`(?:have|has|having|got|with) (?:a|an|any|one|some) (?:(?:assigned|named) )?(?:project )?(?:managers?|pm|lead|engineer(?: in charge)?|owner)(?: assigned)?|(?:have|has) (?:project )?managers?(?: assigned)?`), "cond"),
      nochart: take(wholeWords(`(?:no|without|not have|missing|lack|lacks|lacking) ${ARTICLE}(?:approved |project )?(?:charters?|(?:pdd|proposal) documents?)`), "cond"),
      chart: take(wholeWords("charters?"), "cond"),
      unsent: take(wholeWords(`(?:proposals?|pdds?) (?:(?:is|are|has|have|been|still) )*(?:not (?:yet )?(?:been )?submitted|missing|outstanding|overdue)(?: yet)?|not (?:yet )?(?:been )?(?:submitted|submit) ?${ARTICLE}(?:proposals?|pdds?)?(?: yet)?|(?:no|without) ${ARTICLE}(?:submitted )?(?:proposals?|pdds?)|yet to submit ?${ARTICLE}(?:proposals?|pdds?)?|(?:proposals?|pdds?) not submitted`), "stage"),
      unappr: take(wholeWords("not (?:yet )?(?:been )?approved(?: yet)?|unapproved|(?:still|yet) to be approved"), "stage"),
      aim: take(wholeWords("should (?:be )?(?:finished|done|completed|closed|finish|end|ready)(?= (?:by|before|in|this|next) (?!now|today))")),
      unstart: take(wholeWords("not (?:yet )?(?:been )?start(?:ed)?(?: yet)?|(?:still |yet )to start|unstarted"), "cond"),
      begun: take(wholeWords("(?:have|has|had) (?:already )?(?:been )?(?:started|begun)|already started|started already"), "cond"),
      desk: waitingAt,
      review: take(wholeWords("(?:waiting|wait|awaiting|pending)(?: for)?(?: final| their| the| an?)? ?(?:approvals?|reviews?|decisions?)|(?:approvals?|reviews?|decisions?) (?:(?:is|are|still|that|which|yet) )*(?:pending|waiting|outstanding|open|missing)|(?:under|in|at|being) review(?:ed)?|in (?:the )?approval(?: process| pipeline)?"), "stage"),
      rec: recommended,
      typ: take(/\b(?:non |not |un)budgeted\b|\bnonbudgeted\b/, "cond") || (/ how much | what (?:is|was) | budgeted (?:amounts?|costs?|values?|money|figures?|sums?) /.test(asked) ? null : take(/\bbudgeted\b/, "cond")),
      over: take(wholeWords(`(?:(?:going|gone|run|running|went) )?over ${ARTICLE}(?:approved |planned )?budgets?|over ?(?:spent|spending|spend|runs?|running)|(?:cost|budget) over ?runs?|(?:exceed|exceeds|exceeded|exceeding|above|beyond) ${ARTICLE}(?:approved |planned )?budgets?|spent too much|too expensive|(?:budget|cost|money|financial|finance|spending) (?:problems?|issues?|trouble|concerns?|overruns?)`), "cond"),
      within: take(wholeWords(`(?:within|under|below|inside|on) ${ARTICLE}(?:approved |planned )?budgets?`), "cond"),
      due: take(new RegExp(wholeWords(`over ?due|past ${ARTICLE}(?:planned )?(?:due|end|finish|completion|deadlines?|dates?)(?: dates?)?|(?:missed|passed|exceeded) ${ARTICLE}(?:planned )?(?:deadlines?|finish|end|due|completion)(?: dates?)?|should (?:have(?: been)?|already be|be) (?:finished|done|completed|ended)(?: already| by now| by today)`).source + "|" + wholeWords("should (?:have(?: been)?|already be) (?:finished|done|completed|ended)").source), "cond"),
      late: take(wholeWords(`(?:schedule|time|timing|delivery) (?:problems?|issues?|trouble|concerns?|delays?|slippages?)|later than ${ARTICLE}(?:planned|plan|scheduled|expected)|(?:running |run |getting |falling )?(?:late|behind|delayed|delays?|slipping|slipped|lagging|off (?:track|schedule|plan)|not (?:on|ahead of) ${ARTICLE}(?:time|track|schedule|plan))(?: ${ARTICLE}(?:schedule|plan|time))?`), "cond"),
      time: take(wholeWords(`(?:on|ahead of) ${ARTICLE}(?:time|track|schedule|plan)|ahead`), "cond"),
      pend: take(wholeWords("(?:payments?|invoices?|bills?) (?:(?:is|are|still|that) )*(?:pending|outstanding|due|unpaid|open|waiting|owed)|(?:pending|outstanding|unpaid|open|due) (?:payments?|invoices?|bills?)"), "cond"),
      scope: / scope /.test(asked) && / (chang|revis)/.test(asked) && take(wholeWords("scope(?: changes?| revisions?)?|chang(?:e|es|ed)|revis(?:ed|ions?)"), "cond"),
      carry: carriedForward,
      care: take(wholeWords(`at risk|in (?:trouble|danger)|need(?:s|ing)? ${ARTICLE}(?:some |more |your |special |most )?(?:attention|help|action|support)|(?:have|has|with) ${ARTICLE}(?:problems?|issues?|trouble)|attention|problems?|troubled?|struggling|worry|worried|concerns?`), "cond"),
      inv: take(wholeWords("investments?")),
      prio: take(wholeWords("(top|first|1st|highest|high|second|2nd|medium|third|3rd|low|lowest)(?: |est )?(?:(\\d{1,2}) )?priorit(?:y|ies)"), "prio", 1),
      prioq: take(wholeWords("priorit(?:y|ies)")),
      sev: / risk/.test(rest) ? take(wholeWords("(critical|high|medium|low) severity|(critical|high|medium|low)(?=(?: (?:and|or|open|critical|high|medium|low))* risks?)"), "sev") || (/ risks? (?:that |which )?(?:are|is|rated|marked|have) (?:a |rated |marked |as )*(?:critical|high|medium|low) /.test(asked) ? take(wholeWords("critical|high|medium|low"), "sev") : null) : null,
      cat: take(/\b(financial|finance|budget|cost|schedule|technical|safety|regulatory|resource|vendor|supplier)(?= risks?\b)/, "what", 1),
      mon: / risk/.test(rest) ? take(wholeWords("(?:being )?monitor(?:ed|ing)|watched")) : null,
      risk: take(wholeWords("(?:(?:top|biggest|largest|highest|main|worst|key|major|serious|severe|greatest|most serious|open|critical|active|current|known|recorded) )*risks?(?: register)?(?: open)?")),
      redn: take(wholeWords("budget reductions? amount")),
      got: take(wholeWords("with (?:released budgets?|payments made)"), "cond"),
      ac: take(wholeWords("actual (?:costs?|spend(?:ing)?|expenditure)|costs? (?:so far|to date)|expenditure (?:so far|to date)")),
      unpaid: take(wholeWords("(?:(?:left|remaining|still|yet|available|remains|have) )+to (?:be )?(?:spend|spent|pay|paid)|(?:can|could|may) (?:(?:we|i|they|be|still) )*(?:spend|spent|pay)|unspent|(?:not|never) (?:yet )?(?:been )?(?:spent|paid)(?: yet)?")),
      left: take(wholeWords("remain(?:s|ing)?|left|unreleased|balance|available|(?:not (?:yet )?(?:been )?|still to be |yet to be |to be |still not )released")),
      rel: take(wholeWords("releas(?:e|es|ed|ing)")),
      paid: take(wholeWords("paid|payments?(?: made)?|spent|spend(?:ing)?(?! plan)|spend")),
      req: take(wholeWords("request(?:ed|s)?|ask(?:ed|ing|s)? for")),
      open: (/ risks? /.test(asked) || past) && take(wholeWords("open|unresolved")),
      whodid: / who (?:(?:has|have|had) )?(?:approve[sd]?|submit(?:s|ted)|paid|pays|release[sd]?|closed|reviewe?[sd]?|spent|spends|request(?:s|ed)|ask(?:s|ed)) /.test(asked),
      health: take(wholeWords("healthy?|cpi|spi|perform(?:ance|ing)?|doing")),
      news: takeAll(wholeWords(`(?:what|anything|something|whats) (?:(?:is|has|have|was|else|been) )*(?:new|changed)|new updates?|changed|changes|happened|happening|going on|news|latest(?: updates?| news| changes?| comments?)?|recent(?:ly)?(?: updates?| updated| changes?| changed| news| activity| comments?)?|updates?|updated|activity|comments?|messages?`)),
      cash: take(wholeWords("cash ?flows?(?: plans?)?|cash|spending plans?")),
      fin: reviewStage && take(wholeWords("(?:(?:at|in|with|under|for) )?(?:the )?(?:director )?(?:finance|financial|df)(?: director| department| team)?(?: reviews?| stage| approval)?"), "stage"),
      exe: reviewStage && take(wholeWords("(?:(?:at|in|with|under|for) )?(?:the )?(?:executive|ed)(?: director)?(?: reviews?| stage| approval)?"), "stage"),
      mt: reviewStage && take(wholeWords("(?:(?:at|in|with|under|for) )?(?:the )?(?:managing trustees?|trustees?|(?:senior )?management|mt)(?: reviews?| stage| approval)?"), "stage"),
      sent: take(wholeWords("(?:proposals?|pdds?) (?:(?:is|are|was|were|has|have|been) )*submitted|submitted(?: proposals?| pdds?)?"), "stage"),
      appr: take(wholeWords("approved(?: projects?)?|approval"), "stage"),
      act: take(wholeWords("active|ongoing|on going|running|in (?:progress|execution|delivery)|under ?way|executing|(?:being )?executed"), "cond"),
      share: take(wholeWords("share|percent(?:age)? of(?! (?:completion|(?:the )?work))")) || / how much of (?:the |our )?(?:total )?(?:approved|recommended|requested|released) /.test(asked),
      prog: take(wholeWords("progress(?:ing|ed)?|percent(?:age)?(?: of (?:completion|(?:the )?work(?: done)?))?(?: (?:(?:is|are|has|have|been) )*(?:complete|completed|done|finished))?|how (?:far|complete|advanced|done|finished)(?: along)?|how much (?:of )?(?:the )?(?:work )?(?:(?:has|is|was|have|are|been|·) )*(?:done|completed|finished|complete)|completion (?:rate|percent(?:age)?|level|status)")),
      closed: take(wholeWords("closed|completed|finished|complete|done|handed over"), "stage"),
      who: take(wholeWords(`${MANAGER_WORD}|manag(?:e|es|ed|ing)|responsible(?: for)?|in charge(?: of)?|runs?|handles?|handled|looks? after|leader|leading|led`)) || / who /.test(asked),
      where: take(wholeWords(`sites?|campus|campuses|locations?|located|${inVisitorWords("Campus").toLowerCase()}|${inVisitorWords("Campuses").toLowerCase()}`)),
      stage: take(wholeWords("stages?|status|state|phases?|pipeline|stands?")) || / (summary|overview|summari[sz]e|report) /.test(asked) && !found.full.length && !found.part.length,
      begin: take(wholeWords("start(?:s|ed|ing)?(?: dates?)?|begin(?:s|ning)?|began|commence[sd]?|kick(?:s|ed)? off")),
      end: take(wholeWords(`(?:planned |expected )?(?:finish(?:es|ing)?|end(?:s|ed|ing)?|complet(?:es|ing|ion)|due|deadlines?|deliver(?:ed|y)|dates?|schedule|timeline)(?: dates?)?|close[sd]?|ready`)),
      when: / when | how long /.test(asked),
      plan: take(wholeWords("planned|plans?|scheduled|monthly")),
      small: take(wholeWords("smallest|cheapest|lowest|least(?: expensive)?|minimum|small"), "size"),
      big: take(wholeWords("top|largest|biggest|highest|greatest|most expensive|costliest|expensive|maximum|large|big|major|main"), "size"),
      money: take(wholeWords("budget(?:s|ed)?|costs?|amounts?|value|values|worth|price|money|funds?|funding|figures?")) || / how much /.test(asked),
      count: take(wholeWords("number|count")) || / how many /.test(asked),
      long: take(wholeWords("long|duration"))
    };
  if (/ how (big|large|small) /.test(asked)) {
    asks.big = asks.small = null;
    asks.money = true;
  }
  if (asks.money && !asks.small && !asks.rel && !asks.paid && !asks.left && / (which|what) (?:\S+ ){0,4}projects? .*\bmost /.test(asked)) asks.big = true;
  if (asks.past && asks.appr && /^ (?:what|how much) (?:was|were|is) /.test(asked)) asks.money = true;
  if (asks.paid && !asks.cash) take(/\b(?:per|by|each|every) month\b/);
  if (asks.prog && /^how much/.test(asks.prog[0]) && !/ (budget|cost|money|amount) /.test(asked)) asks.money = null;
  if (asks.closed && asks.closed[0] === "complete" && / (?:projects?|that|which|will|to|should|we|they) complete /.test(asked)) {
    asks.end = asks.closed;
    asks.closed = null;
  }
  if (new RegExp(` (?:all|across) (?:the |of the |our |your )?(?:\\d+ )?(?:sites|campuses|locations|${inVisitorWords("Campuses").toLowerCase()}) `).test(asked) && !/ (each|every|per|by) /.test(asked)) asks.where = null;
  asks.end = asks.end || asks.aim;
  asks.where = asks.where || / where /.test(asked) && !asks.stage;
  const asksAny = (...h) => h.some(b => asks[b]);
  const MONTH_RX = MONTHS.map((h, b) => b === 4 ? "mayy" : h + "|" + h.slice(0, 3) + (b === 8 ? "|sept" : "")).join("|"),
    SMALL_NUMBER = "two|three|four|five|six|seven|eight|nine|ten|\\d{1,2}",
    periodOf = take(new RegExp(`\\b(?:(?:in|within|over|during) )?(?:the )?(next|coming|last|past) (${SMALL_NUMBER}) (day|week|month)s?\\b|\\b(within) (${SMALL_NUMBER}) (day|week|month)s?\\b`), "span", 1),
    dayMonth = take(new RegExp(`\\b(?:(on|by|before|after|until|till|since|from|up to) )?(?:the )?(?:(\\d{1,2})(?:st|nd|rd|th)? (?:of )?(${MONTH_RX})|(${MONTH_RX}) (\\d{1,2})(?:st|nd|rd|th)?)(?: (20\\d\\d))?\\b`), "span", 1),
    yesterday = take(/\byesterday\b/, "span"),
    laterIn = take(/\b(?:(?:the )?(?:rest|remainder) of (?=(?:this|the) (?:month|year|week)\b)|later (?=this (?:month|year|week)\b))/),
    thisNextLast = take(laterIn ? /\b(this|the) (month|week|year)\b/ : /\b(this|next|last|coming) (month|week|year)\b/, "span", 1),
    monthName = take(new RegExp(`\\b(?:(by|before|after|until|since|in|for|during|of) )?(?:the )?(?:(?:end|beginning|start) of )?(${MONTH_RX})(?: (20\\d\\d))?\\b`), "span", 1),
    yearNumber = take(/\b(?:(in|during|for|by|before|after|until|since) )?(20\d\d)\b/, "span", 1),
    soon = take(/\bsoon\b/, "span"),
    addDays = (h, b) => new Date(Date.parse(h) + b * 864e5).toISOString().slice(0, 10);
  if ([...asked.matchAll(new RegExp(` (?:${MONTH_RX}) `, "g"))].length > 1) return cant("I can't answer that one: please ask about one month at a time.");
  let span = null;
  const month = (h, b) => {
      const y = new Date(Date.UTC(h, b + 1, 0)).toISOString().slice(0, 10);
      return {
        from: y.slice(0, 8) + "01",
        to: y,
        name: `${capital(MONTHS[+y.slice(5, 7) - 1])} ${y.slice(0, 4)}`
      };
    },
    thisYearNo = +today.slice(0, 4),
    thisMonthNo = +today.slice(5, 7) - 1;
  const inThePast = / (?:was|were|did|got|had|(?:have|has|having)(?! (?:a|an|to|their|its|the|no|any|planned|yet|still) )) /.test(asked),
    asksStage = asks.appr || asks.sent || asks.unsent || asks.fin || asks.exe || asks.mt || asks.review;
  if (dayMonth) {
    const h = MONTHS.findIndex(b10 => b10.startsWith((dayMonth[3] || dayMonth[4]).slice(0, 3))),
      b = dayMonth[6] ? +dayMonth[6] : h >= 6 === thisMonthNo >= 6 ? thisYearNo : h >= 6 ? thisYearNo - 1 : thisYearNo + 1,
      y = +(dayMonth[2] || dayMonth[5]),
      v = `${b}-${String(h + 1).padStart(2, "0")}-${String(y).padStart(2, "0")}`,
      w = dayMonth[1] || "on";
    if (!y || y > +month(b, h).to.slice(8)) return cant("I can't answer that one: please check the date.");
    span = w === "on" ? {
      from: v,
      to: v,
      name: "on " + dayText(v)
    } : w === "before" ? {
      from: "",
      to: addDays(v, -1),
      name: "before " + dayText(v)
    } : w === "after" ? {
      from: addDays(v, 1),
      to: "9999",
      name: "after " + dayText(v)
    } : /since|from/.test(w) ? {
      from: v,
      to: "9999",
      name: "since " + dayText(v)
    } : {
      from: "",
      to: v,
      name: "up to " + dayText(v)
    };
  } else if (yesterday) {
    const h = addDays(today, -1);
    span = {
      from: h,
      to: h,
      name: `yesterday (${dayText(h)})`
    };
  } else if (monthName) {
    const h = MONTHS.findIndex(b10 => b10.startsWith(monthName[2].slice(0, 3))),
      b = monthName[3] ? +monthName[3] : h >= 6 === thisMonthNo >= 6 ? thisYearNo : h >= 6 ? thisYearNo - 1 : thisYearNo + 1;
    span = month(b, h);
    /by|until/.test(monthName[1] || "") ? span = {
      from: "",
      to: span.to,
      name: "by the end of " + span.name
    } : monthName[1] === "before" ? span = {
      from: "",
      to: new Date(Date.parse(span.from) - 864e5).toISOString().slice(0, 10),
      name: "before " + span.name
    } : monthName[1] === "after" ? span = {
      from: new Date(Date.parse(span.to) + 864e5).toISOString().slice(0, 10),
      to: "9999",
      name: "after " + span.name
    } : monthName[1] === "since" ? span = {
      from: span.from,
      to: "9999",
      name: "since " + span.name
    } : span.one = true;
  } else if (yearEnd) span = {
    from: "",
    to: thisYearNo + "-12-31",
    name: "by the end of " + thisYearNo
  };else if (laterIn && thisNextLast && thisNextLast[2] !== "week") span = {
    from: addDays(today, 1),
    to: thisNextLast[2] === "month" ? month(thisYearNo, thisMonthNo).to : thisYearNo + "-12-31",
    name: "later in " + (thisNextLast[2] === "month" ? month(thisYearNo, thisMonthNo).name : thisYearNo)
  };else if (thisNextLast && thisNextLast[2] === "month") span = {
    ...month(thisYearNo, thisMonthNo + (thisNextLast[1] === "this" ? 0 : thisNextLast[1] === "last" ? -1 : 1)),
    one: true
  };else if (thisNextLast && thisNextLast[2] === "year" && thisNextLast[1] !== "last") {
    const h = thisYearNo + (thisNextLast[1] === "this" ? 0 : 1);
    span = {
      from: h + "-01-01",
      to: h + "-12-31",
      name: String(h)
    };
  } else if (yearNumber) {
    const h = +yearNumber[2],
      b = yearNumber[1] || "";
    span = /by|until/.test(b) ? {
      from: "",
      to: h + "-12-31",
      name: "by the end of " + h
    } : b === "before" ? {
      from: "",
      to: h - 1 + "-12-31",
      name: "before " + h
    } : b === "after" ? {
      from: h + 1 + "-01-01",
      to: "9999",
      name: "after " + h
    } : b === "since" ? {
      from: h + "-01-01",
      to: "9999",
      name: "since " + h
    } : {
      from: h + "-01-01",
      to: h + "-12-31",
      name: String(h)
    };
  } else if (periodOf) {
    const h = periodOf[1] || periodOf[4],
      b = periodOf[2] || periodOf[5],
      y = periodOf[3] || periodOf[6],
      v = +b || NUMBERS[b],
      back = /last|past/.test(h),
      w = y === "month" ? (() => {
        const x = new Date(Date.parse(today));
        x.setUTCMonth(x.getUTCMonth() + (back ? -v : v));
        return x.toISOString().slice(0, 10);
      })() : addDays(today, (back ? -1 : 1) * v * (y === "week" ? 7 : 1));
    span = back ? {
      from: w,
      to: today,
      name: `in the last ${v} ${y}s`
    } : {
      from: today,
      to: w,
      name: `in the next ${v} ${y}s`
    };
  } else if (thisNextLast && thisNextLast[2] === "week" && !asks.news) {
    const h = addDays(today, -(new Date(today).getUTCDay() + 6) % 7 + (thisNextLast[1] === "last" ? -7 : /next|coming/.test(thisNextLast[1]) ? 7 : 0)),
      b = addDays(h, 6);
    span = {
      from: laterIn ? addDays(today, 1) : h,
      to: b,
      name: `${laterIn ? "later this" : thisNextLast[1] === "the" ? "this" : thisNextLast[1]} week (${dayText(laterIn ? addDays(today, 1) : h)} to ${dayText(b)})`
    };
  } else if (thisNextLast && thisNextLast[1] === "last" && !/ (?:the|in|over|during|past) last week /.test(asked)) {
    const h = addDays(today, -14),
      b = addDays(today, -8);
    span = {
      from: h,
      to: b,
      name: `last week (${dayText(h)} to ${dayText(b)})`
    };
  } else if (/ today /.test(asked) && !/ (?:by|of|until|till|to) today /.test(asked) && (asks.begin || asks.end || asks.closed || asks.news || (asks.paid || asks.rel || asksStage) && inThePast)) span = {
    from: today,
    to: today,
    name: `today (${dayText(today)})`
  };else if (thisNextLast && thisNextLast[2] === "week") {
    const h = thisNextLast?.[1] === "next" || thisNextLast?.[1] === "coming" ? 1 : -1,
      b = new Date(Date.parse(today) + h * 7 * 864e5).toISOString().slice(0, 10);
    span = h > 0 ? {
      from: today,
      to: b,
      name: "in the next 7 days"
    } : {
      from: b,
      to: today,
      name: "in the last 7 days"
    };
  } else if (thisNextLast) found.odd.push(thisNextLast[0]);
  if (span && thisNextLast && / (?:by|until|till) (?:the )?(?:this|next|coming) (?:month|week|year) /.test(asked)) span = {
    from: "",
    to: span.to,
    name: span.one ? "by the end of " + span.name : "up to " + dayText(span.to)
  };
  if (soon && !span) span = {
    from: today,
    to: new Date(Date.parse(today) + 30 * 864e5).toISOString().slice(0, 10),
    name: "in the next 30 days"
  };
  if (thisNextLast && thisNextLast[0].trim() === "this year" && !laterIn && (asks.rel || asks.paid || asks.unpaid || asks.left || asks.money || asks.req || asks.rec || asks.appr) && !asks.begin && !asks.begun && !asks.end && !asks.closed && !asks.when && !asks.cash && !asks.plan && !asks.news) span = null;
  if (span && asks.begun) {
    asks.begin = asks.begun;
    asks.begun = null;
  }
  if (!span && asks.begin && !asks.begun && /^(?:started|began|begun)$/.test(asks.begin[0]) && !asks.when && !asks.end && !asks.long && (asksStage || asks.unappr) && !/ (?:did|dates?) /.test(asked)) {
    asks.begun = asks.begin;
    asks.begin = null;
  }
  const stillToCome = span && / (?:will|(?:yet|still|have|has|going|left|remaining|due|need|needs) to|still) /.test(asked) && !/ (?:did|started|began|finished|ended|closed|completed) /.test(asked);
  if (span && span.from > today && (span.one || /^\d{4}$/.test(span.name)) && / (?:was|were|did|started|began|begun|commenced|finished|ended|closed|completed|delivered) /.test(asked) && !/ (?:will|would|be|to|planned|plan|plans|expected|should|going|due|scheduled|must|is|are|supposed) /.test(asked)) return cant(`I can't answer that one: ${span.name} is still ahead. Ask what is planned for it, or which projects are planned to start or finish then.`);
  if (span && (asks.begin || asks.end || asks.closed)) take(/\b(?:should|must|has to|have to|needs? to)\b/, "stop");
  const limits = [],
    LIMIT_FIELD = {
      released: "rel",
      release: "rel",
      paid: "paid",
      spent: "paid",
      payments: "paid",
      requested: "req",
      request: "req",
      requests: "req",
      recommended: "rec",
      recommendation: "rec",
      approved: "appr"
    },
    limitField = (h, b) => {
      const y = asked.slice(0, h),
        v = asked.slice(b),
        w = / (released|release|paid|spent|payments|requested|requests?|recommended|recommendation|approved)(?: (?:budgets?|amounts?|values?|money|sums?|costs?|of|is|are|was|were|be|a|an|the|with|to|for|at|by))* $/.exec(y) || /^ (?:(?:was|were|is|are|has|have|had|been|be|of|in|already|so|far|the|their|its|it|budget|budgets) )*(released|paid|spent|payments|requested|recommended|approved)(?= )/.exec(v);
      return w ? {
        f: LIMIT_FIELD[w[1]]
      } : / (?:projects?|ones|those|project s) $/.test(y) ? {
        f: "rec",
        prj: true
      } : / (?:and|or) $/.test(y) && limits.length ? {
        f: limits[limits.length - 1].f,
        prj: limits[limits.length - 1].prj
      } : {
        f: / (?:budgets?|costs?|costing|worth|value|amount|budgeted)(?: (?:is|are|of|a|an|with|at))* $/.test(y) || /^ (?:in )?(?:budgets?|value|worth) /.test(v) ? "rec" : null
      };
    },
    limitFieldAt = (b, y) => limitField(spot[b], spot[b + y - 1] + 1);
  markKind = "lim";
  {
    const h = /\bbetween (\d{3,}) and (\d{3,})\b/.exec(rest);
    if (h) {
      const b = limitFieldAt(h.index, h[0].length);
      cut(h);
      const y = Math.min(+h[1], +h[2]),
        v = Math.max(+h[1], +h[2]);
      limits.push({
        up: true,
        eq: true,
        v: y,
        ...b
      }, {
        up: false,
        eq: true,
        v,
        ...b
      });
    }
    for (let b; b = /\b(more|over|above|greater|bigger|higher|exceed(?:s|ing)?|less|under|below|cheaper|smaller|lower|at least|at most|up to)(?: than)? (\d{3,})\b/.exec(rest);) {
      const y = limitFieldAt(b.index, b[0].length);
      cut(b);
      limits.push({
        ...y,
        up: /more|over|above|greater|bigger|higher|exceed|least/.test(b[1]),
        eq: /least|most|up to/.test(b[1]),
        v: +b[2]
      });
    }
  }
  const limitedFields = new Set(limits.map(h => h.f).filter(h => h && h !== "rec"));
  if (!limits.length && asks.appr && / (?:have|has|with|having|got) (?:an? |the |their )?approved budgets? /.test(asked) && !asks.rel && !asks.paid && !asks.req && !/ how much /.test(asked)) {
    asks.appr = null;
    asks.money = null;
    asks.hasbac = true;
  }
  const limited = limits.length ? limits : null,
    numberWord = take(/\b(\d{1,2})\b/, "what", 1) || take(wholeWords(Object.keys(NUMBERS).slice(1).join("|"))),
    howMany = asks.prio?.[2] ? +asks.prio[2] : numberWord ? +numberWord[1] || NUMBERS[numberWord[0]] : 0;
  if (asks.prio?.[2]) {
    if (numberWord) twice = true;
    asks.big = true;
  }
  if (numberWord && !howMany) found.odd.push("0");
  if (twice || [thisNextLast, monthName, yearEnd, soon, yearNumber, periodOf, dayMonth, yesterday].filter(Boolean).length > 1) return cant("I can't answer that one: please ask about one thing and one period at a time.");
  if (/ (left|remaining|remains) to (do|finish|complete|build) | work (left|remaining) /.test(asked)) found.odd.push("left to do");
  if (/\bIT\b/.test(question) && question !== question.toUpperCase() || / it projects? /.test(asked)) found.odd.push("IT");
  const nameHas = (x, h) => nameKeys("project", x, x.name).some(S5 => S5.k.some(j => sameWord(j, h) || h.length > 3 && !NO_PREFIX.has(h) && j.startsWith(h))),
    unread = [...rest.matchAll(/[^ ·]+/g)].filter(h => !STOP_WORDS.has(h[0])),
    leftOver = unread.map(h => h[0]);
  for (const m of unread) {
    const h = m[0],
      put = w => marks.push({
        g: w,
        s: spot[m.index],
        e: spot[m.index] + h.length
      }),
      b = managers.filter(y10 => wordsOf(y10.full_name).some(v10 => sameWord(v10, h))),
      y = places.filter(v10 => nameKeys("site", v10, v10).some(x => x.k.some(S5 => S5 === h || S5 === h + "s"))),
      v = visible.some(x => nameKeys("project", x, x.name).some(S5 => S5.k.some(j => sameWord(j, h) || h.length > 3 && !NO_PREFIX.has(h) && j.startsWith(h))));
    h.length > 3 && h.endsWith("s") && asked.includes(` how many ${h} `) && !asked.includes(` how many ${h} project`) ? found.odd.push(h) : b.length === 1 ? (found.man.add(b[0].id), put("person")) : y.length === 1 ? (found.site.add(y[0]), put("site")) : v && !/^(out|fit|up|off|board)$/.test(h) && !(GENERIC_WORDS.has(h) && !asked.includes(` ${h} project`) && !visible.some(x => nameHas(x, h) && found.w.some(o10 => o10.t !== h && o10.t.length > 2 && !STOP_WORDS.has(o10.t) && nameHas(x, o10.t)))) ? (found.part.push(h), put("project")) : found.odd.push(h);
  }
  subjectKind = () => found.site.size || found.man.size || found.full.length || found.part.length || span || limited || howMany || / (?:back|others|rest) /.test(asked) || Object.keys(asks).some(h => asks[h] && /^(?:past|carry|inv|prio|late|due|time|over|within|unstart|begun|act|chart|nochart|noman|got|hasman|hasbac|care|scope|pend|hold|norisk|unsent|sent|fin|exe|mt|review|unappr|appr|closed)$/.test(h)) ? "set" : Object.keys(asks).some(h => asks[h] && !/^(?:help|count)$/.test(h)) || found.odd.filter(h => !/^(nice|great|good|work|job|cool|perfect|wow|bye|goodbye|awesome|well|done|sorry|understood|excellent|fine|sure|test|testing|lol|haha|super|amazing|interesting|love|oh|alright|see|soon|have|day|morning|clear|makes|sense)$/.test(h)).length > 1 ? "field" : false;
  let personBefore = "";
  if (!found.man.size && / (he|she|him|his|her|hers) /.test(asked)) {
    for (const h of [...(body?.history || [])].reverse()) {
      const b = wordsOf(h.content),
        y = managers.filter(v => wordsOf(v.full_name).some(x => b.includes(x)));
      if (y.length === 1) {
        found.man.add(y[0].id);
        personBefore = y[0].full_name;
        break;
      }
      if (y.length) break;
    }
    if (!found.man.size) return cant("I can't answer that one" + (isManager ? "." : ": please name the project manager."));
  }
  let context = null,
    contextBase = null,
    depends = false,
    onlyApproved = false;
  const POINTER = /^(?:that|this|those|these|them|they|their|theirs|it|its|there|ones?|same)$/,
    narrowing = v02 => (v02?.w || []).filter(v => v.g && v.g !== "what" && (v02.sp || v.g !== "span") || /^(?:not|projects?|investments?)$/.test(v.t) || v02.sp && !/^(?:how|many|much|which|what|is|are|was|were|do|does|did|show|list|me|the|in|on|at)$/.test(v.t)),
    STAGE_ASKS = ["unsent", "sent", "fin", "exe", "mt", "review", "unappr", "appr", "closed"],
    remember = h => {
      const own = found.w.map(b => ({
          t: b.t,
          g: marks.find(y => y.s <= b.s && y.e >= b.e)?.g || (/^[0-9]+$/.test(b.t) ? "lim" : "")
        })),
        v02 = context || contextBase;
      let inh = narrowing(v02);
      if (limited) own.forEach((v, x) => {
        if (v.g !== "lim" || !/^[0-9]/.test(v.t)) return;
        let y = x + 1;
        while (own[y] && /^(?:was|were|is|are|has|have|had|been|be|of|in|already|so|far|the|their|its|it|budgets?)$/.test(own[y].t)) y++;
        if (own[y] && LIMIT_FIELD[own[y].t]) {
          for (let z = x + 1; z <= y; z++) own[z].g = "lim";
          return;
        }
        y = x - 1;
        while (own[y] && own[y].g === "lim") y--;
        while (own[y] && /^(?:budgets?|amounts?|values?|money|sums?|costs?|of|is|are|was|were|be|a|an|the|with|to|for|at|by)$/.test(own[y].t)) y--;
        if (own[y] && LIMIT_FIELD[own[y].t]) {
          for (let z = y; z < x; z++) own[z].g = "lim";
          return;
        }
        const k = {
          payments_made: "paid",
          amount_released: "released",
          su_requested_amount: "requested",
          bac: "approved"
        }[sortedBy.k];
        if (k) v.t += " " + k;else {
          if (!/^(?:projects?|ones|those)$/.test(own[y]?.t || "")) {
            let z = x - 1;
            while (own[z] && own[z].g === "lim") z--;
            own[z + 1].t = "projects " + own[z + 1].t;
          }
          v.t += " projects";
        }
      });
      if (own.some(v => v.g === "site") && !notAt && inh.some(v => v.g === "site" && /^(?:not|except|excluding|outside|other|apart)$/.test(v.t))) inh = inh.filter(v => v.g !== "site");
      return {
        P: picked,
        tag: tags.filter(Boolean),
        inv: !!asks.inv,
        dep: depends,
        appr: !!asks.appr,
        money: !!(asks.money || !sortedBy.n && (asks.rel || asks.paid || asks.req) || asks.rec || asks.left || asks.unpaid),
        pay: sortedBy.n || asks.unpaid || asks.left ? null : asks.paid ? "paid" : asks.rel ? "released" : null,
        left: !!(asks.left || asks.unpaid),
        got: asks.got ? /payment/.test(asks.got[0]) ? "paid" : "released" : v02?.got || null,
        cf: [...new Set([...(v02?.cf || []), ...["late", "due", "time", "over", "within", "unstart", "begun", "act", "chart", "nochart", "noman"].filter(b => asks[b])])],
        sg: [...new Set([...(v02?.sg || []), ...STAGE_ASKS.filter(b => asks[b] && !asks.money)])],
        sp: !!v02?.sp || !!span && !!(asks.begin || asks.end || asks.begun || asks.closed || asks.when),
        w: v02 ? [...inh, ...own.filter((v, x) => !POINTER.test(v.t) && !(v.t === "of" && POINTER.test(own[x + 1]?.t || "")))] : own,
        ...h,
        st: !!h?.st || !!v02?.st
      };
    };
  {
    const bare0 = !found.full.length && !found.part.length,
      tail = addsOn || /^ (?:what|how) about /.test(asked);
    if (bare0 && !asks.help || tail) {
      const noun = asked.search(/ projects? /),
        ref = h => {
          const m = h.exec(rest);
          return !!m && !(noun >= 0 && noun < spot[m.index]);
        },
        names = !!(found.site.size || found.man.size || !bare0),
        flags = Object.keys(asks).filter(h => asks[h]),
        fl2 = flags.filter(h => h !== "count"),
        only = h => fl2.every(b => h.split(" ").includes(b)),
        verb = / (?:is|are|was|were|has|have|had|did|does|do|will|would|should|can|could) /.test(asked),
        tot = / (?:total|totals|sum|combined|together) /.test(asked),
        sumy = / (?:overview|summary|summari[sz]e|report) /.test(asked),
        wall = / (?:portfolio|overall|altogether|all|every|each|everything|we|our|us|my|i|programme|program|capex|capital|sites|campuses|locations|list|top(?! priorit)|other|others) /.test(asked) || / managers /.test(asked) && !/^ who are the (?:project )?managers /.test(asked),
        own = noun >= 0 || wall || !!span && /^ (?:what|anything|something) (?:else )?(?:starts?|begins?|finish(?:es)?|ends?|closes?|happens|is (?:planned|due|starting|finishing|ending|closing)) /.test(asked),
        here1 = /^ how many projects (?:are|were) there $/.test(asked),
        place = bare0 && (/ (?:that|this) (?:site|campus|location|manager|person) /.test(asked) || / there /.test(asked) && !/ (?:is|are|was|were|be|been) there | there (?:is|are|was|were|be|will|has|have|any) /.test(asked)),
        many = place || bare0 && (/ (?:of (?:them|those|these)|those|the same(?: ones?)?|these(?! (?:days|figures|numbers|data))|(?:that|this) (?:group|list)|(?:only|just|show|list|the) (?:me )?(?:the )?ones) /.test(asked) && !/ which ones /.test(asked) || ref(/ (?:them|they|their|theirs) /)),
        one2 = bare0 && (ref(/ (?:it|its|that one|this one) /) || / (?:that|this) project | the project (?!(?:with|that|which|who|whose|in|on|of|for|named|called|managed|managers?|leads?|portfolio|list|register|names?|office|team) |at [^ ])/.test(asked)),
        that = bare0 && !many && !one2 && ref(/ (?:that|this) (?!(?:site|campus|location|manager|person|projects?|month|year|week|day|time|morning|quarter|stage|portfolio|programme|portal|demo|system|page|screen) )/) && !/ (?:anything|something|everything|nothing|ones?|things?|money|amounts?|budgets?|all|any|sites?|managers?|people|risks?|payments?|approvals?|proposals?|who|which) that /.test(asked),
        wh2 = bare0 && noun < 0 && !wall && /^ which (?!(?:sites?|campus|campuses|locations?|(?:project )?managers?|pms?|months?|stages?|person|people|years?|weeks?|risks?|investments?|approvals?|proposals?|priority) )/.test(asked),
        few = bare0 && noun < 0 && !wall && / how many (?:are|were|have|had|is|of) /.test(asked),
        frag = bare0 && !own && !verb && found.w.length < 5 && !names && !!(flags.length || tot),
        bit = bare0 && !own && !fl2.length && !many && !one2 && !that && !wh2 && !few && !!(found.site.size || found.man.size || span || limited) && found.w.length < 8 && !found.odd.length && found.w.every(h => /^(?:how|many|much|which|ones?|at|in|for|on|the|of|by|with|from|during|just|only|now|then|please|ok|okay|and|to|not|except|excluding|outside|without|than|those)$/.test(h.t) || marks.some(b => b.s <= h.s && b.e >= h.e && /^(?:site|person|project|span|lim)$/.test(b.g))),
        half = bare0 && !own && !names && fl2.length > 0 && !limited && !howMany && (!span || !!(asks.paid || asks.rel)) && only("rel paid left unpaid req rec appr money who where when begin end big small prog share risk long sev cat"),
        cnt1 = bare0 && / how many projects (?:(?:is|are|was|were) (?:that|this|those|these|they|it)|(?:are )?(?:we )?(?:talking about|involved)) $/.test(asked),
        short = !names && !/ (?:projects?|portfolio|total|totals|overall|altogether|combined|all|we|our|us|sites?|campus|campuses|managers|which|list|every|each|any|anything|everything|top|programme|november) /.test(asked) && !howMany && flags.length > 0,
        list0 = bare0 && !fl2.length && !names && /^ (?:(?:can|could|may) (?:you|i|we) )?(?:show|give|see|list|display|get|have)(?: me| us)?(?: (?:the|that|this|a|full|whole|complete|entire))* lists?(?: please)? $|^ (?:the |a |full )*lists? (?:please )?$/.test(asked),
        each1 = bare0 && / (?:for|per|at|in|by|on|of) each(?: one| of them)? $/.test(asked),
        hmf = names && found.w.length < 8 && only("money") && /^ (?:and |so |then )?how much(?: money)?(?: (?:is|was|were|are|it|did we (?:pay|spend|release)))* (?:for|at|in|on|by|with|from|of) /.test(asked),
        whp = /^ which (?:one )?(?:has|have) the (?:most|fewest|least|largest|biggest|highest) /.test(asked),
        weak = only("money who where when begin end big small share"),
        bare1 = !fl2.length && !!asks.count && !names && !span && !limited && !found.odd.length && found.w.length < 6,
        say0 = () => cant("I can't answer that one: please name the project, the " + inVisitorWords("campus") + " or the project manager."),
        full0 = () => cant("I can't answer that one: please ask the whole question, I can't tell what it goes on with."),
        none0 = () => cant("I can't answer that one: the answer before had no projects in it, so please ask the whole question.");
      if (many || one2 || that || tail || wh2 || whp || few || frag || bit || half || short || here1 || bare1 || cnt1 || each1 || hmf || list0) {
        let h = null,
          hi2 = 0,
          gap = false,
          g12 = false,
          g22 = false;
        const b = body?.history || [],
          mem = body?.mem || new Map(),
          put = (y, v) => answer({
            question: personBefore ? y.replace(/\b(?:he|she|him|his|hers?)\b/i, personBefore) : y,
            history: v === void 0 ? [] : b.slice(0, v),
            mem: v === void 0 ? new Map() : mem
          }, me, tables, replay);
        for (let y = b.length - 1; y >= 0; y--) {
          if (b[y].role !== "user") continue;
          const k = y + "|" + b[y].content;
          mem.has(k) || mem.set(k, answer({
            question: b[y].content,
            history: b.slice(0, y),
            mem
          }, me, tables, true));
          const v = mem.get(k);
          if (v?.gloss) {
            g12 = true;
            if (tail && found.w.length < 4 && !h) break;
            continue;
          }
          if (v && !v.fallback) {
            h = v;
            hi2 = y;
            break;
          }
          if (v?.subj === "set") {
            gap = true;
            break;
          }
          if (v?.subj) g22 = true;
        }
        if (tail && g12 && !h && !gap && found.w.length < 4) return put("What is " + question, b.length);
        if ((gap || g22) && tail && !many && !one2 && !that && (names ? fl2.length > 0 : !own)) return full0();
        if (gap) {
          if (many || one2 || that || cnt1 || each1 || list0 || !own && !names && !(verb && !tail && !wh2 && !few && (half || short) && !(weak && asks.who)) || names && !own && (wh2 || few || notAt)) return full0();
        } else if (!h) {
          if (one2 || cnt1 || (each1 || list0) && b.length || that && b.length || many && (b.length || !found.site.size && !found.man.size)) return say0();
        } else {
          if (place) h = {
            ...h,
            loose: false
          };
          const single = h.P?.length === 1,
            nar = !!h.P && (h.tag.length > 0 || h.inv || !!h.one),
            txt = v => v.map(y => y.t).join(" ").replace(/\b(?:(?:at|in|on|for|of|from|by|and|only)(?: the)? )+(?=(?:at|in|on|for|of|from|by|and|only)\b|$)/g, "").replace(/ (?:at|in|on|for|of|from|by|the|and|only)$/, ""),
            n12 = question.replace(/^\W*(?:what|how) about\b/i, "").replace(/^\W*(?:how many|which)(?: (?:ones?|of (?:them|those|these)))?(?= (?:are|is|were|at|in|on|for|with|under|have|has|do)\b)/i, "").replace(/^\W*(?:are|is|were) (?=(?:at|in|on|for|with|under|managed|by)\b)/i, ""),
            stg = ["unsent", "sent", "fin", "exe", "mt", "review", "unappr", "appr", "closed"].some(y => asks[y]) && !asks.money,
            fam = {
              late: 1,
              due: 1,
              time: 1,
              over: 2,
              within: 2,
              unstart: 3,
              begun: 3,
              act: 3,
              chart: 4,
              nochart: 4
            },
            clash = !!(asks.act || asks.unstart || asks.begun) && (h.sg || []).some(y => y !== "appr" && (y !== "unappr" || asks.act)) ? "stage" : STAGE_ASKS.some(y => y !== "appr" && (y !== "unappr" || (h.cf || []).includes("act")) && asks[y]) && !asks.money && (h.cf || []).some(y => fam[y] === 3) ? "cond" : "",
            turn = (h.cf || []).some(y => fam[y] && flags.some(v => v !== y && fam[v] === fam[y] && !asks[y])),
            soft = (h.cf || []).includes("late") && !!asks.due || (h.cf || []).includes("due") && !!asks.late;
          if (each1) return h.per ? put((h.per === "site" ? "sites" : "managers") + " and their projects") : full0();
          if ((bare1 && !own || list0) && !here1) {
            if (h.P && !h.P.length) return none0();
            if (!h.w || h.one || h.loose && list0) return full0();
            if (!h.money && !list0) return put(txt(h.w));
            if (!list0 && (h.pay || h.left || h.loose)) return full0();
            const v = narrowing(h);
            return put((list0 ? "show the " : "how many ") + txt(v) + (v.some(y => /^(?:projects?|investments?)$/.test(y.t)) ? "" : " projects"));
          }
          if (/^ (?:by )?how much(?: (?:over|late|behind|more))? $/.test(asked) && (/ by /.test(asked) || / (?:over|late|behind|more) $/.test(asked))) return h.w && (h.cf || []).some(y => /^(?:late|due|over)$/.test(y)) ? put(txt(h.w)) : full0();
          if (h.past && !asks.past && !own && !here1 && (half || frag || wh2 || few || that || many || tail || bit)) return put(n12.replace(/\b(?:of )?(?:that|them|those|these)\b/gi, "") + " " + ((h.w || []).filter(v => v.g === "site" && !found.site.size || !asks.open && !asks.closed && /^(?:still|open|closed|finished|completed|unfinished)$/.test(v.t)).map(v => v.t).join(" ") + " " + h.past));
          if ((tail || wh2 || whp) && h.per && !names && !span && / (?:most|least|fewest|largest|biggest|highest|smallest|lowest) /.test(asked)) return put((h.per === "site" ? "which site has " : "which manager has ") + n12.replace(/^\W*(?:which )?(?:one )?(?:has|have)\b/i, "").replace(/\bones?\b/gi, "projects"));
          if (tail && !names && noun < 0 && h.w && !h.one && !h.dep && !h.inv && h.P && fl2.length === 1 && (asks.inv || asks.past)) {
            const v = put(txt(h.w) + (asks.inv ? " for the investments" : " " + asks.past[0]));
            if (v && !v.fallback) return v;
          }
          if (cnt1) {
            if (h.one || !h.w || h.pay || h.left || h.loose || !nar && h.money) return full0();
            const v = narrowing(h);
            return put("how many " + txt(v) + (v.some(y => /^(?:projects?|investments?)$/.test(y.t)) ? "" : " projects"));
          }
          if (here1) {
            if (nar && !h.one) context = h;
          } else if (!(tail && (asks.inv || asks.past))) {
            if (tail && h.left && h.w && /^ to (?:be )?(?:spend|spent|pay|paid|release|released) $/.test(asked)) return put(txt(h.w).replace(/ ?\bto (?:be )?(?:spend|spent|pay|paid|release|released)\b/, "") + " " + n12);
            if ((that || frag || one2) && / percent(?:age)? /.test(asked) && !/ (?:complete|completed|done|finished|progress) /.test(asked)) {
              const v = h.w || [],
                y = g => txt(v.filter(x => x.g === g));
              return h.pay && !h.loose && !h.one && !h.dep && !h.inv && !v.some(x => /^(?:stage|cond|prio|lim|size|sev|span)$/.test(x.g)) ? put(`what percentage of the budget is ${h.pay}${y("site") ? " at " + y("site") : ""}${y("person") ? " for " + y("person") : ""}`) : full0();
            }
            if (that && h.appr && h.money && !nar && (asks.rel || asks.paid) && !asks.left && !asks.unpaid && / of (?:that|this) /.test(asked)) return put(`how much of the approved budget is ${asks.paid ? "paid" : "released"}`);
            if (that && h.got && h.w && !h.one && only("money") && !asks.count && !/ (?:worth|together|cost) /.test(asked) && / (?:how much|what) /.test(asked)) return put("how much was " + h.got + " on " + txt(narrowing(h)).replace(/^(?!.*\bprojects?\b)/, "projects "));
            if (that && h.money && h.w && !h.one && !h.loose && only("money") && !asks.count && !/ (?:worth|together|total) /.test(asked) && / (?:how much|what) /.test(asked)) return put(txt(h.w));
            if (names && !many && !one2 && !that && h.w && !h.one && only("money") && /^ (?:and |so |then )?how much(?: money)?(?: (?:is|was|were|are|it|did we (?:pay|spend|release)))* (?:for|at|in|on|by|with|from|of) /.test(asked) && found.w.length < 8 && !found.part.length && !found.full.length) {
              const v = put(txt(h.w.filter(v10 => !(v10.g === "site" && found.site.size || v10.g === "person" && found.man.size || v10.g === "span" && span))) + " " + n12.replace(/\bhow much(?: money)?\b/i, h.money ? "" : "how much"));
              return v.fallback ? full0() : v;
            }
            const sum1 = asks.appr && !asks.money && h.money && !h.st && (tail || frag) && only("appr");
            if (sum1) asks.money = ["amount"];
            if ((few || wh2 || frag) && !many && !one2 && !that && !own && h.w && !h.one && !sum1 && (stg && h.st || clash || turn && !soft)) {
              const g = stg && h.st ? "stage" : clash || "cond";
              return put(txt(h.w.filter(y => y.g !== g)) + " " + n12.replace(/^\W*(?:are|is|were|have|has)\b/i, ""));
            }
            if ((tail || bit) && !many && !one2 && !that && !own && !sum1 && !found.odd.length) {
              const g = new Set([...marks.map(y => y.g)].map(y => y === "cond" || y === "sev" ? "stage" : y)),
                state = g.has("stage") || g.has("prio") || g.has("lim") || g.has("size") && !!h.size,
                what = flags.filter(y => y !== "count" && !marks.some(v => v.g !== "what" && asks[y] && asks[y][0] && asked.slice(v.s, v.e).trim() === String(asks[y][0]).trim()) && !(y === "who" && asks[y] === true));
              if (!g.size && !flags.length) return say0();
              if ((names || span || state) && !what.length) {
                if (!h.w) return full0();
                if (h.dep && !names && !state && !h.pay) return full0();
                const y = v10 => {
                  const x = v10 === "cond" || v10 === "sev" ? "stage" : v10;
                  return !x || x === "what" ? true : /^(site|person|project)$/.test(x) ? !(g.has(x) || g.has("project") || x === "project" && names) : !g.has(x);
                };
                const lw2 = g.has("lim") && limits.every(v10 => !v10.f) && !h.w.some(v10 => v10.g !== "lim" && /^(?:releas|paid|pay|spent|request)/.test(v10.t)) ? h.w.filter(v10 => v10.g === "lim").map(v10 => v10.t.split(" ").pop()).find(v10 => LIMIT_FIELD[v10] && LIMIT_FIELD[v10] !== "rec") : "";
                const v = put(txt(h.w.filter(v10 => y(v10.g))) + " " + n12 + (lw2 ? " " + lw2 : ""));
                if (!(v.fallback && h.one && names && !what.length && !flags.length)) return v;
              }
            }
            if (names && (many || one2 || that || wh2 || few)) {
              const alt = v => v.g === "site" && found.site.size || v.g === "person" && found.man.size;
              if ((wh2 || few) && !many && h.w && !h.one && h.w.some(alt)) return put(txt(h.w.filter(v => !alt(v))) + " " + n12);
              if ((wh2 || few) && !many && !h.loose && found.site.size && h.tag.some(v => places.some(y => v === "at " + y))) return full0();
              if (h.loose && h.P && h.w && !h.per && (wh2 || few) && !fl2.length) return put(txt(h.w.filter(v => !/^(?:site|person|project)$/.test(v.g))) + " " + n12);
              if (!h.P || h.loose) return h.P || h.other ? full0() : say0();
              if (!h.P.length) return none0();
              if (one2) {
                if (!single) return say0();
                found.site.size && (asks.where = true);
                found.site.clear();
                found.full = h.P;
                depends = true;
              } else if (nar) context = h;
            } else if (!names) {
              const lean = wh2 || few || frag || half;
              if ((one2 || many || that || lean && !own) && h.P && !h.P.length) return none0();
              if (one2) {
                if (!h.P || h.loose) return h.other ? full0() : say0();
                if (single) found.full = h.P;else if (/ (?:of|from) it /.test(asked) && !h.one) {
                  if (nar) context = h;
                } else return say0();
              } else if (many && place && single && !h.one && h.tag.length) {
                context = h;
              } else if (many) {
                if (h.news && h.tag.length && / (?:these|those) projects /.test(asked)) h = {
                  ...h,
                  loose: false
                };
                if (!h.P || h.loose) return h.other ? full0() : say0();
                if (single && h.one && !h.w.some(v => v.g === "project") && / (?:how many|which) (?:[a-z]+ ){0,3}of (?:them|those|these) | only (?:those|these|the ones) /.test(asked)) return put(txt(narrowing(h)) + " " + n12.replace(/^\W*only (?:those|these|the ones)\b/i, ""));
                if (single && !(limited && !h.one)) {
                  if (h.one && / (?:how many|which) (?:[a-z]+ ){0,3}of (?:them|those|these) /.test(asked)) return full0();
                  found.full = h.P;
                } else context = h;
              } else if (that) {
                if (!h.P || h.loose || !single && /^ (?:is|are|was|were|does|did) (?:that|this) /.test(asked)) return full0();
                if (single) found.full = h.P;else if (nar) context = h;
                onlyApproved = !!(context && h.appr && h.money);
              } else if (tail || lean || h.one && short) {
                if (h.other || !h.P) {
                  if (!own && (h.other || tail)) return full0();
                } else if (h.loose) {
                  if (weak && !own && (!verb || tail || asks.who)) return full0();
                  if (h.tag.length && !own && !sumy) context = h;
                } else if (single) {
                  if (h.one && / ones /.test(asked)) return full0();
                  if (!own && !asks.big && !asks.small && !few && !wh2 && !tot) found.full = h.P;else if (tail && !own && (asks.big || asks.small)) return full0();
                } else if (nar && !own && !sumy && !(tot && verb) && !(half && verb && asks.appr && h.st)) {
                  context = h;
                  if (half && verb && !tail && !wh2 && !few) goesOn = true;
                }
              }
            }
          }
          if (context || bare0 && found.full.length) {
            depends = true;
            if (!context && h) contextBase = h;
          }
          if (context?.inv) asks.inv = asks.inv || ["investments"];
        }
      }
    }
  }
  if (asks.health && /^(doing|perform)/.test(asks.health[0]) && (found.site.size || found.man.size || found.part.length) && !asks.prog && !/ cpi | spi | well | badly /.test(asked)) {
    asks.prog = asks.health;
    asks.health = null;
  }
  const nameHasAll = (h, b) => b.every(y => nameKeys("project", h, h.name).some(v => v.k.some(x => sameWord(x, y) || y.length > 3 && !NO_PREFIX.has(y) && x.startsWith(y))));
  let picked = context ? context.P : asks.inv ? visible.filter(h => h.portfolio === "investment") : capex;
  tagBox.odd = () => found.odd;
  tagBox.named = () => found.full.length > 0;
  const named = found.full.length || found.part.length,
    pool = named ? visible : picked;
  if (found.full.length) picked = found.full;
  if (found.part.length) {
    let h = (found.full.length ? found.full : pool).filter(b => nameHasAll(b, found.part));
    if (!h.length) {
      const g = found.grp.map(w => pool.filter(b => nameHasAll(b, w)));
      if (found.grp.length + found.full.length > 1 && found.grp.flat().length === found.part.length && g.every(w => w.length === 1)) {
        found.full = h = [...new Set([...found.full, ...g.flat()])];
        found.part = [];
      } else if (found.full.length) return cant("I can't answer that one: please ask about one project at a time.");
    }
    if (!h.length && !found.full.length) return cant(`I can't answer that one: I found no project with “${found.part.join(" ")}” in its name.`);
    if (h.length && !asks.inv && !found.full.length && !context) {
      const b = h.filter(y => y.portfolio !== "investment");
      b.length ? h = b : asks.inv = ["investments"];
    }
    picked = h.length ? h : picked;
  }
  const unknown = found.odd,
    tags = context ? [...context.tag] : [],
    keep = (h, b) => {
      picked = picked.filter(h);
      tags.includes(b) || tags.push(b);
    };
  tagBox.t = tags;
  tagBox.picked = () => picked;
  if (onlyApproved && picked.some(h => !isApproved(h))) keep(isApproved, "with an approved budget");
  if (found.man.size && !named && asks.who && !/ who /.test(asked)) asks.who = null;
  if (/^ who am i $/.test(asked)) return cant("I can't answer that one.");
  if (notAt && (found.site.size !== 1 || named) || notManagedBy && (found.man.size !== 1 || named)) return cant("I can't answer that one.");
  if (found.site.size && !found.full.length) keep(h => !notAt === found.site.has(h.campus), (notAt ? "not at " : "at ") + listOf([...found.site]));
  if (found.man.size && !found.full.length) keep(h => !notManagedBy === assignments.some(b => b.project_id === h.id && found.man.has(b.user_id)), (notManagedBy ? "not managed by " : "managed by ") + listOf(managers.filter(h => found.man.has(h.id)).map(h => h.full_name)));
  const managersOf = h => listOf(assignments.filter(b => b.project_id === h.id).map(b => (tables.user_profiles || []).find(y => y.id === b.user_id)?.full_name).filter(Boolean)),
    metricsOf = h => (tables.project_metrics || []).find(b => b.id === h.id) || {},
    stageOf = h => STAGE[h.workflow_stage] || h.workflow_stage,
    risks = isManager ? [] : visibleRows("project_risks_scored", tables.project_risks_scored || [], tables, me).filter(h => h.status !== "closed"),
    NO_RISKS_FOR_PM = "The risk register is kept by the PMO and is not part of a project manager's view. Ask about a project's risks in its conversation on Updates.",
    SEVERITIES = ["critical", "high", "medium", "low"],
    // a visitor's list without planned dates or without progress: a dash, never 0%
    plannedPart = b => b.own_state !== undefined && !(b.start_date && b.end_date) ? "—" : `${Math.round((metricsOf(b).time_elapsed_fraction || 0) * 100)}%`,
    lateBy = h => { const n = Math.round((Date.parse(today) - Date.parse(h.end_date)) / 864e5), x = Math.max(0, Math.min(100, Math.round((metricsOf(h).time_elapsed_fraction || 0) * 100)) - Math.round(Number(h.pct_complete) || 0)); return isOverdue(h) ? `${n} day${n === 1 ? "" : "s"} late` : x ? `${x} point${x === 1 ? "" : "s"} behind` : "Marked as delayed"; },
    isOverdue = h => !!h.end_date && h.end_date < today && !h.actual_end_date && h.workflow_stage !== "closed",
    charters = new Set(visibleRows("project_attachments", tables.project_attachments || [], tables, me).filter(h => /^(pdd|epdd)|charter/i.test(h.file_name || "")).map(h => h.project_id)),
    riskTable = h => tableOf(["Risk", "Severity", "Owner", "Mitigation"], h.map(b => [b.title, b.severity, b.owner || "—", b.mitigation_plan || "—"]));
  if (isManager && [...found.man].some(h => h !== me.id) && !unknown.length) return say("another project manager", "You see the projects assigned to you; the PMO keeps the list of all project managers and their projects.", null, "project managers", void 0, false);
  if (asks.avg && !found.odd.length) {
    if (named || progressLimit || limited || span || soon || howMany || thisYear || Object.keys(asks).some(h10 => asks[h10] && !/^(avg|money|rec|appr|count|end)$/.test(h10)) || / (why|not|no|except|without) /.test(asked)) return cant("I can't answer that one.");
    const g = asks.appr && /project/.test(asks.appr[0]) && !/ approved (?:budget|amount|value)s? /.test(asked);
    if (g) {
      keep(y => y.workflow_stage === "approved", "at " + STAGE.approved);
      asks.appr = null;
    }
    const h = asks.appr ? picked.filter(isApproved) : picked,
      b = sumOf(h, y => asks.appr ? y.bac : y.df_recommended_amount);
    if (!h.length) return cant("I can't answer that one.");
    return say(`average ${asks.appr ? "approved" : "finance-recommended"} budget of a project${tags.filter(Boolean).map(y => " " + y).join("")}`, `**${money(b / h.length)}** on average: ${money(b)} ${asks.appr ? "approved" : "finance-recommended"} on ${h.length} project${h.length === 1 ? "" : "s"}.`, money(b / h.length), "average budget");
  }
  const periodText = () => span.one ? "in " + span.name : span.name.replace(/^\d{4}$/, "in $&"),
    isPastPeriod = () => !!span && (span.from ? span.from <= today : true) && !asks.cash && !asks.begin && !asks.end && !asks.closed && (asks.rel || / (?:did|have|has|was|were|been|spent|paid|payments?) /.test(asked)) && !/ (?:will|planned|plan|plans|expected|should|going) /.test(asked),
    paymentsOf = h => {
      const b = new Set(h.map(y => y.id));
      return visibleRows("project_payments", tables.project_payments || [], tables, me).filter(y => b.has(y.project_id) && (!span || y.paid_on >= span.from && y.paid_on <= span.to));
    },
    releasedIn = h => h.filter(y => y.amount_released > 0 && y.budget_release_date && y.budget_release_date >= span.from && y.budget_release_date <= span.to);
  if (named && found.man.size && !asks.who && !asks.noman) return cant("I can't answer that one.");
  if (replay && named && picked.length === 1 && !asks.big && !asks.small) return unknown.length && !found.full.length ? cant("") : remember({
    one: true
  });
  if (named && picked.length === 1 && !asks.big && !asks.small && !(unknown.length && !found.full.length)) {
    basis.projects = 1;
    const h = picked[0],
      b = metricsOf(h),
      y = [],
      nm2 = h.name,
      done = Number(h.pct_complete) || 0,
      ex2 = isApproved(h),
      kind = [];
    let hd2 = null;
    const add = (v10, x, S5) => {
        kind.push(v10);
        y.push(x);
        hd2 ??= S5 ?? null;
      },
      ago = asks.when && (asks.appr || asks.sent || asks.fin || asks.exe || asks.mt || asks.review || asks.paid) || asks.whodid || asks.share || / (?:approval|approved|submission|submitted) dates? | dates? (?:of|for) (?:the |its |their )?(?:approval|submission) /.test(asked);
    if (!unknown.length && !howMany && !limited && !asks.hold && !span && !asks.past && !asks.carry && !asks.prio && !ago) {
      if (asks.risk) {
        if (isManager) return say("risks", NO_RISKS_FOR_PM, null, "risks");
        const v10 = risks.filter(x => x.project_id === h.id);
        add("open risks", v10.length ? riskTable(v10) : `No open risks are recorded on ${nm2}.`, `${v10.length} risk${v10.length === 1 ? "" : "s"}`);
      }
      if (asks.typ) add("project type", `${nm2} is ${notBudgeted(h) ? "not " : ""}a **budgeted** project.`);
      if (asks.who || asks.noman || asks.hasman) {
        const v10 = managersOf(h);
        add("project manager", v10 ? `**${v10}** ${/,| and /.test(v10) ? "manage" : "manages"} ${nm2}.` : `No project manager is assigned to ${nm2}.`);
      }
      if (asks.redn) add("requested less recommended by finance", `Finance recommended **${money((h.su_requested_amount || 0) - (h.df_recommended_amount || 0))}** less than requested: ${money(h.su_requested_amount)} requested, ${money(h.df_recommended_amount)} recommended.`, money((h.su_requested_amount || 0) - (h.df_recommended_amount || 0)));
      if (asks.got) asks[/payment/.test(asks.got[0]) ? "paid" : "rel"] = ["got"];
      if (asks.ac) add("actual cost", +h.actual_cost > 0 ? `**${money(h.actual_cost)}** actual cost of ${nm2} so far.` : `No actual cost has been entered for ${nm2} yet.`, +h.actual_cost > 0 ? money(h.actual_cost) : null);
      if (asks.rel) add("budget released", `**${money(h.amount_released)}** released${ex2 ? ` of the approved **${money(h.bac)}**` : "; the project has no approved budget yet"}${asks.when && h.budget_release_date ? `; release date **${dayText(h.budget_release_date)}**` : ""}.`, money(h.amount_released));
      if (asks.paid && !+h.payments_made && +h.actual_cost > 0 && / (?:spent|spend|spending|costs?) /.test(asked)) add("money spent", `**${money(h.actual_cost)}** spent so far on ${nm2} (actual cost). No payments are recorded.`, money(h.actual_cost));else if (asks.paid) add("payments made", `**${money(h.payments_made)}** paid out of **${money(h.amount_released)}** released.`, money(h.payments_made));
      if (asks.unpaid) add("left to spend", ex2 ? `**${money(h.bac - h.payments_made)}** of the approved ${money(h.bac)} is not paid out yet; ${money(h.amount_released)} released, ${money(h.payments_made)} paid.` : `${nm2} has no approved budget yet; it is at ${stageOf(h)}.`, ex2 ? money(h.bac - h.payments_made) : null);
      if (asks.left) {
        const v10 = ex2 ? h.bac - h.amount_released : null;
        add("still to be released", v10 == null ? `${nm2} has no approved budget yet. Finance recommended ${money(h.df_recommended_amount)}; ${money(h.amount_released)} released so far.` : `**${money(v10)}** of the approved ${money(h.bac)} is still to be released.`, v10 == null ? null : money(v10));
      }
      if (asks.over || asks.within) add("spending against the plan", b.budget_flag === "over" ? `Yes, ${nm2} is **over budget**: ${money(h.actual_cost)} spent for work worth ${money(b.earned_value)} by the plan (CPI ${b.cpi}).`.replace("Yes, ", asks.over ? "Yes, " : "No, ") : b.budget_flag === "within" ? `${asks.over ? "No" : "Yes"}, ${nm2} is within budget: ${money(h.actual_cost)} spent for work worth ${money(b.earned_value)} by the plan (CPI ${b.cpi}).` : !(+h.actual_cost > 0) && !(+h.payments_made > 0) ? `${nm2} has no spending to measure yet; it is at ${stageOf(h)}.` : !(+h.bac > 0) ? `${nm2} has no approved budget, so I can't say; ${money(+h.actual_cost || h.payments_made)} is spent so far.` : `${money(+h.actual_cost || h.payments_made)} is spent on ${nm2} so far, but no work done is recorded to measure it against.`);
      if (asks.req || asks.rec || asks.money && !asks.rel && !asks.paid && !asks.left && !asks.unpaid && !asks.over && !asks.within) add(asks.req && !asks.rec ? "requested amount" : asks.rec && !asks.req ? "finance recommendation" : "budget", ex2 ? `Approved budget **${money(h.bac)}** (requested ${money(h.su_requested_amount)}, finance recommended ${money(h.df_recommended_amount)}); ${money(h.amount_released)} released so far.` : `Finance recommended **${money(h.df_recommended_amount)}** (requested ${money(h.su_requested_amount)}). There is no approved budget yet: the project is at ${stageOf(h)}.`, asks.req && !asks.rec ? money(h.su_requested_amount) : asks.rec && !asks.req ? money(h.df_recommended_amount) : ex2 ? money(h.bac) : asks.appr ? null : money(h.df_recommended_amount));
      if (asks.late || asks.due || asks.time) add("schedule", h.workflow_stage === "closed" ? `${nm2} is closed${h.actual_end_date ? `; it finished on ${dayText(h.actual_end_date)}${h.end_date ? ` (planned ${dayText(h.end_date)})` : ""}` : ""}.` : isOverdue(h) ? `${nm2} is **past its planned finish** of ${dayText(h.end_date)} by ${lateBy(h).replace(" late", "")} and ${done}% complete.` : b.schedule_flag === "delayed" && !(done / 100 < b.time_elapsed_fraction) ? `${nm2} is **marked as delayed**: ${done}% complete.${h.end_date ? ` Planned finish ${dayText(h.end_date)}.` : " No planned finish is recorded."}` : b.schedule_flag === "delayed" ? `${nm2} is **behind its plan**: ${done}% complete, ${Math.round(b.time_elapsed_fraction * 100)}% planned by today. Planned finish ${dayText(h.end_date)}.` : b.schedule_flag === "on_time" && !(h.start_date && h.end_date) ? `${nm2} is ${done}% complete. ${h.end_date ? `Planned finish ${dayText(h.end_date)}; no planned start` : "No planned finish"} is recorded, so I can't say whether it is on schedule.` : b.schedule_flag === "on_time" ? `${nm2} is **on schedule**: ${done}% complete, ${Math.round(b.time_elapsed_fraction * 100)}% planned by today. Planned finish ${dayText(h.end_date)}.` : `${nm2} has not started${h.start_date && h.end_date ? `; it is planned from ${dayText(h.start_date)} to ${dayText(h.end_date)}` : h.start_date ? `; its planned start is ${dayText(h.start_date)}` : h.end_date ? `; its planned finish is ${dayText(h.end_date)}` : "; no planned dates are recorded"}.`);
      if (asks.prog || asks.closed || asks.act || asks.health && !/ cpi | spi /.test(asked)) add("progress", `${nm2} is **${done}%** complete${ex2 && h.workflow_stage !== "closed" && b.time_elapsed_fraction > 0 ? `; ${Math.round(b.time_elapsed_fraction * 100)}% was planned by today` : ""}. Stage: ${stageOf(h)}.`, `${done}%`);
      if (/ cpi | spi /.test(asked)) add("performance", b.cpi == null && b.spi == null ? `${nm2} has no performance figures yet; it is at ${stageOf(h)}.` : `CPI **${b.cpi ?? "—"}** (cost), SPI **${b.spi ?? "—"}** (schedule); 1 is on plan, below 1 is behind it.`);
      if (asks.begin || asks.begun || asks.end || asks.when && !asks.rel || asks.unstart || asks.plan && !asks.cash || asks.long) add("dates", `${h.start_date && h.end_date ? `Planned from **${dayText(h.start_date)}** to **${dayText(h.end_date)}**${asks.long && h.duration_months ? ` (${h.duration_months} months)` : ""}` : h.start_date ? `Planned start **${dayText(h.start_date)}**` : h.end_date ? `Planned finish **${dayText(h.end_date)}**` : "No planned dates are recorded"}. ${h.actual_start_date ? `Started on ${dayText(h.actual_start_date)}` : "Not started yet"}${h.actual_end_date ? `, finished on ${dayText(h.actual_end_date)}` : h.actual_start_date ? `, ${done}% complete` : ""}.`);
      if (asks.stage || asks.by || asks.appr && !asks.money || asks.unappr || asks.review || asks.fin || asks.exe || asks.mt || asks.sent || asks.unsent) add("stage", `${nm2} is at **${stageOf(h)}**.`);
      if (asks.where || / where /.test(asked) && !asks.stage) add("site", h.campus ? `${nm2} is at **${h.campus}**.` : `No site is recorded for ${nm2}.`);
      if (asks.care) {
        const v10 = [isOverdue(h) ? "past its planned finish" : h.workflow_stage === "approved" && b.schedule_flag === "delayed" && "behind its plan", h.workflow_stage === "approved" && b.budget_flag === "over" && "over budget", ...SEVERITIES.slice(0, 2).map(x => risks.some(S5 => S5.project_id === h.id && S5.severity === x) && "a " + x + " risk")].filter(Boolean);
        add("what needs attention", v10.length ? `**${nm2}** needs attention: ${v10.join(", ")}.` : `Nothing stands out: ${nm2} is not behind its plan and not over budget${isManager ? "" : ", and it has no high or critical risk"}.`);
      }
      if (asks.prioq) add("priority", `${nm2} is **${{
        top_priority: "1st",
        second_priority: "2nd",
        third_priority: "3rd"
      }[h.priority] || "without a"} priority**.`);
      if (asks.scope) add("scope", `The scope of ${nm2} **${h.scope_change ? "was changed" : "has not been changed"}** since its approval.`);
      if (asks.pend) add("payments pending", h.payments_pending ? `${nm2} has payments pending.` : `No payment is marked as pending on ${nm2}.`);
      if (asks.inv) add("portfolio", h.portfolio === "investment" ? `${nm2} is an investment project, outside the capital portfolio.` : `${nm2} belongs to the capital portfolio; it is not an investment project.`);
      if (asks.cash && !span) {
        if (isManager) return say("the cash-flow plan", "The monthly cash-flow plan is kept by the PMO and is not part of a project manager's view.", null, "cash-flow plan");
        const v10 = (tables.project_cashflows || []).filter(x10 => x10.project_id === h.id && +x10.amount).sort((x10, S5) => String(x10.month).localeCompare(String(S5.month))),
          x = money(sumOf(v10, S5 => S5.amount));
        add("cash-flow plan", v10.length ? `**${x}** planned in all.

${tableOf(["Month", "Planned"], v10.map(S5 => [`${capital(MONTHS[+String(S5.month).slice(5, 7) - 1])} ${String(S5.month).slice(0, 4)}`, money(S5.amount)]))}` : `No cash flow is planned on ${nm2}.`, v10.length ? x : null);
      }
      if (asks.chart || asks.nochart) add("charter", charters.has(h.id) ? `${nm2} has a charter in Documents.` : `${nm2} has no charter in Documents.`);
      if (asks.news) {
        const v10 = visibleRows("comments", tables.comments || [], tables, me).filter(x => x.project_id === h.id).sort((x, S5) => S5.created_at.localeCompare(x.created_at)).slice(0, 3);
        add("updates", v10.length ? tableOf(["Date", "By", "Update"], v10.map(x => [dayText(x.created_at), x.author_name, clip(quoted(x.body))])) : `There are no updates on ${nm2} yet.`);
      }
    }
    if (!unknown.length && !howMany && !limited && !isManager && span?.one && (asks.plan || asks.cash || (asks.paid ? span.from > today : asks.money)) && !asks.rel && !asks.left) {
      const v10 = sumOf((tables.project_cashflows || []).filter(x => x.project_id === h.id && String(x.month).startsWith(span.from.slice(0, 7))), x => x.amount);
      add("cash-flow plan for " + span.name, v10 ? `**${money(v10)}** planned on ${nm2} in ${span.name}.` : `Nothing is planned on ${nm2} in ${span.name}.`, v10 ? money(v10) : null);
    }
    if (!unknown.length && !howMany && !limited && !y.length && (asks.paid || asks.rel) && !asks.left && !asks.unpaid && isPastPeriod()) {
      if (asks.paid) {
        const v10 = paymentsOf([h]),
          x = sumOf(v10, S5 => paidOut(S5));
        add("payments made", v10.length ? `**${money(x)}** paid on ${nm2} ${periodText()}, in ${v10.length} payment${v10.length === 1 ? "" : "s"}.` : `Nothing was paid on ${nm2} ${periodText()}.`, money(x));
      }
      if (asks.rel) add("budget released", releasedIn([h]).length ? `**${money(h.amount_released)}** released on ${nm2} on ${dayText(h.budget_release_date)}.` : `Nothing was released on ${nm2} ${periodText()}${h.budget_release_date ? `; the release was on ${dayText(h.budget_release_date)}` : ""}.`, releasedIn([h]).length ? money(h.amount_released) : money(0));
    }
    const v = [["Stage", stageOf(h)], [inVisitorWords("Campus"), h.campus || "—"], ["Project manager", managersOf(h) || "none"], ["Finance recommended", money(h.df_recommended_amount)], ["Approved budget", ex2 ? money(h.bac) : "not yet"], ["Released", money(h.amount_released)], ["Planned", h.start_date || h.end_date ? `${dayText(h.start_date)} to ${dayText(h.end_date)}` : "no dates recorded"], ["Complete", `${done}%`], ...(isManager ? [] : [["Open risks", String(risks.filter(x => x.project_id === h.id).length)]])],
      w = tableOf(["", ""], v);
    if (!y.length && !unknown.length && found.part.length && !found.full.length && asks.count && !Object.keys(asks).some(x => asks[x] && x !== "count") && !howMany && !limited && !span && !ago) return say(`${h.portfolio === "investment" ? "investment " : ""}projects with “${found.part.join(" ")}” in the name`, `**1 project**.
${projectTable(picked)}`, "1 project", "projects");
    if (!y.length) {
      const x = unknown.length || howMany || ago || thisYear || / (why|not|no) /.test(asked) || limited || asks.hold || span || asks.past || asks.carry || asks.prio || asks.count;
      return x ? (note("not understood"), {
        answer: `I can't answer that one. This is what the portal holds on ${nm2}:
${w}`,
        headline: null,
        used: null,
        fallback: true
      }) : say(`overview of ${nm2}`, w, null, "overview", 0);
    }
    return say(`${listOf([...new Set(kind)])} ${kind.every(x => /risks|released|made|updates|attention|plan for/.test(x)) ? "on" : "of"} ${nm2}`, y.join("\n\n"), kind.length === 1 ? hd2 : null, kind[0], nm2, 1);
  }
  if (/ (?:who (?:is|are|was)|whos) (?:(?:the|our|your|their) )?(?:[^ ]+ ){0,2}(?:director|trustees?|executive|chief|sponsor|chair[a-z]*|ceo|cfo|president) /.test(asked)) return cant("I can't answer that one: the demo names its project managers, not the people who approve.");
  if (/ who (?:was|is|were|are|got|gets|has been|have been) (?:being )?paid | who (?:received|receives|got|gets) /.test(asked)) return cant("I can't answer that one: who received the money stands with each payment, on the Payments page.");
  if (/ (?:approval|approved|submission|submitted) dates? | dates? (?:of|for) (?:the |its |their )?(?:approval|submission) /.test(asked) || span && (asksStage || asks.unappr) && !asks.begin && !asks.end && !asks.closed && !asks.rel && !asks.paid && !asks.cash && !asks.plan && !asks.news) return cant("I can't answer that one: the demo keeps the stage a project has reached, not the day it got there.");
  if (asks.inv && / (?:capital|capex)(?: projects?)? (?:and|plus|with|including) (?:the )?investments? | investments?(?: projects?)? (?:and|plus|with|including) (?:the )?(?:capital|capex) | includ(?:e|es|ing) (?:the )?investments? /.test(asked)) return cant("I can't answer that one: capital and investment projects are kept apart. Please ask about one of the two at a time.");
  if (asks.by) return cant("I can't answer that one: the demo keeps the stage a project has reached, not who approved it.");
  if (!isManager && / (?:monthly|board|management|progress) reports? | reporting | reports /.test(asked) && unknown.every(h => /^(?:board|reports?|reporting|download|open|export|period|print|send|email|generate|create|make)$/.test(h))) return cant("I can't answer that one: the report itself is on the Monthly Report page.");
  if (unknown.length || asks.whodid || / (why|not|no|except|without|excluding|neither|never) /.test(rest)) return cant(`I can't answer that one${unknown.length && !unknown.some(h => /^(why|not|no|except|without|never)$/.test(h)) ? `: I did not understand ${listOf([...new Set(unknown)].slice(0, 3).map(h => `“${h}”`))}` : ""}.`);
  const askedOuter = asked.replace(/ (in|on|from|inside|within|across|by|through) (this|the|your|our|my) (portal|demo|system) /g, " "),
    asksPrice = !!asks.money || / (expensive|cheap|cheapest) /.test(asked);
  if (/ (monthly|board) reports? /.test(asked)) return cant("I can't answer that one" + (isManager ? "." : ": the report itself is on the Monthly Report page."));
  if (!named && asks.money && / (a|one|each|every|per|single) project /.test(asked) && !/ (which|top|largest|biggest) /.test(asked)) return cant("I can't answer that one: please name the project, or ask for the top 5 projects.");
  if (!named && !found.site.size && !found.man.size && !asks.help && (/ (portal|demo|system) /.test(askedOuter) && !(asks.count && / projects? /.test(asked)) || (/ price /.test(asked) || asks.money && / (it|this|that) /.test(askedOuter) && !(body?.history || []).some(h => h.role === "user")) && !/ (projects?|portfolio|total|totals|overall|all) /.test(asked) && !Object.keys(asks).some(h => asks[h] && !/^(money|who|big|small)$/.test(h)))) return cant("I can't answer that one" + (asksPrice ? ": the demo holds the figures of its projects, not the price of the portal itself." : "."));
  const joinedKinds = w => new Set([...asked.matchAll(new RegExp(` ${w}(?= )`, "g"))].map(m => {
      const h = m.index + 1,
        b = marks.filter(y10 => y10.e <= h).sort((y10, v) => v.e - y10.e)[0],
        y = marks.filter(v => v.s >= h + w.length).sort((v, x) => v.s - x.s)[0];
      return b && y && b.g === y.g ? b.g : "mixed";
    })),
    orKinds = joinedKinds("or"),
    andKinds = joinedKinds("and");
  if ([...orKinds].some(h => !/^(site|person|project|stage|cond|sev)$/.test(h))) return cant("I can't answer that one: please ask about one thing at a time.");
  if (asks.news && asks.news.every(h => /^(latest|recent|recently)$/.test(h)) && (/ projects? /.test(asked) || ["appr", "closed", "begin", "end", "sent", "rel", "paid", "fin", "exe", "mt", "review", "unappr", "money", "req"].some(h => asks[h])) || (asks.late || asks.due) && (asks.begin || asks.begun || asks.unstart) || asks.act && asks.closed) return cant("I can't answer that one.");
  if (/ and (also |then )?(how|what|who|which|when|where|whats) /.test(asked) && !/ projects? .*and (also )?who /.test(asked)) return cant("I can't answer that one: please ask one thing at a time.");
  if (found.site.size < 2 && found.man.size < 2 && !named && / (?:which|who|what) (?:[a-z·]+ ){0,3}(?:has|have|had|is|are|was|were|got|needs?|spent|paid) (?:the )?(?:more|fewer|less|bigger|larger|higher|smaller|lower|better|worse|cheaper) /.test(rest)) return cant("I can't answer that one: please name the two you want to compare.");
  if (named && asks.inv) {
    picked = picked.filter(h => h.portfolio === "investment");
    if (!picked.length) return cant("I can't answer that one.");
  }
  if (named || asks.inv) basis.projects = picked.length;
  if (howMany && !asks.big && !asks.small && !asks.rel) return cant("I can't answer that one.");
  if (asks.hold) return replay ? {
    other: true
  } : say("projects on hold or cancelled", "The portal has no such status, so I can't tell. A project stands at one of seven stages, from “Proposal not submitted” to “Closed”; “Where do we stand overall?” counts them.", null, "on hold");
  if (asks.help) return cant("");
  if (named) tags.push(found.full.length ? "" : `with “${found.part.join(" ")}” in the name`);
  if (asks.past) {
    if (notAt || asks.act || asks.appr && !asks.money || asks.unappr || asks.fin || asks.exe || asks.mt || asks.review || asks.sent || asks.unsent || asks.unpaid || asks.prioq || asks.risk || asks.late || asks.due || asks.over || asks.paid || asks.left || asks.who || named || span || limited || asks.where && !found.site.size || asksAny("big", "small", "prog", "stage", "news", "begin", "end", "when", "long", "care", "scope", "pend", "health", "prio", "inv", "share", "req")) return cant("I can't answer that one.");
    if (replay) return {
      ...remember(),
      P: null,
      other: true,
      past: asks.past[0]
    };
    const all0 = visibleRows("past_projects", tables.past_projects || [], tables, me),
      ly2 = /^last |^(?:previous|prior) (?:fiscal |financial )?year$/.test(asks.past[0]) ? all0.map(y => y.fiscal_year || "").sort().pop() : "",
      h = all0.filter(y => (!found.site.size || found.site.has(y.campus)) && (!ly2 || y.fiscal_year === ly2)),
      b = h.filter(y => y.status !== "closed"),
      g = asks.closed && !asks.open ? h.filter(y => y.status === "closed") : asks.open || h.length > 8 ? b : h,
      pl = y => `${y} project${y === 1 ? "" : "s"}`;
    basis.projects = h.length;
    return found.man.size ? cant("I can't answer that one.") : say(`projects of ${ly2 ? "last year (" + ly2 + ")" : "past years"}${found.site.size ? " " + tags[0] : ""}`, `**${pl(h.length)}** of ${ly2 ? "last year" : "past years"}: ${b.length} still open, ${h.length - b.length} closed; ${money(sumOf(h, y => y.approved_amount))} approved, ${money(sumOf(h, y => y.released_amount))} released.` + (g.length ? `
${g === h && b.length < h.length ? tableOf(["Project", inVisitorWords("Campus"), "Now", "Approved"], [...g].sort((y, v) => (y.status === "closed") - (v.status === "closed")).map(y => [y.name, y.campus || "—", y.status === "closed" ? "closed" : "open", money(y.approved_amount)])) : tableOf([g === b || b.length === h.length ? "Still open" : "Closed", inVisitorWords("Campus"), "Year", "Approved"], g.map(y => [y.name, y.campus || "—", y.fiscal_year || "—", money(y.approved_amount)]))}` : ""), (y => (asks.rel || asks.appr || asks.money) && !asks.count ? money(sumOf(y, v => asks.rel ? v.released_amount : v.approved_amount)) : pl(y.length))(asks.open ? b : asks.closed ? g : h), "past projects", isManager ? "your past projects" : "the Past Projects page");
  }
  if (asks.carry) {
    if (isManager) return say("projects carried forward", "The list of projects carried forward is kept by the PMO and is not part of a project manager's view.", null, "carry forward");
    if (tags.length || span || limited || asksAny("big", "small", "rel", "paid", "unpaid", "left", "who", "where", "prog", "stage", "late", "due", "over", "news", "when", "begin", "end", "risk", "appr", "closed", "act", "care")) return cant("I can't answer that one.");
    if (replay) return {
      other: true
    };
    const h = tables.carry_forward_projects || [];
    basis.projects = h.length;
    return say("projects carried forward from the year before", `**${h.length} projects**, ${money(sumOf(h, b => b.amount))}. They are counted beside this year's ${capex.length} projects.`, `${h.length} projects`, "carry forward");
  }
  if (!span && (asks.late || asks.due || asks.time) && (asks.closed || asks.end && / did /.test(asked))) {
    if (/ (will|would|might|may|could) /.test(asked)) asks.closed = asks.end = null;else {
      if (asksAny("who", "big", "small", "money", "rel", "paid", "left", "over", "within", "prog", "care", "news", "cash", "risk", "act", "prio", "scope", "pend", "stage") || limited || asks.where && !found.site.size) return cant("I can't answer that one.");
      if (replay) {
        keep(y => y.workflow_stage === "closed", "at " + STAGE.closed);
        return remember({
          st: true
        });
      }
      const g = !!asks.time && !asks.late && !asks.due,
        h = picked.filter(y => y.workflow_stage === "closed" && y.end_date && y.actual_end_date),
        b = h.filter(y => g === y.actual_end_date <= y.end_date).sort((y, v) => y.actual_end_date.localeCompare(v.actual_end_date)),
        far = y => Math.round((Date.parse(y.actual_end_date) - Date.parse(y.end_date)) / 864e5);
      return say(`closed projects that finished ${g ? "on time" : "late"}${tags.filter(Boolean).map(y => " " + y).join("")}`, !h.length ? `None of ${isManager ? "your assigned" : "these"} projects is closed yet.` : `${b.length ? `**${b.length} of ${h.length}** closed projects` : h.length === 1 ? "The one closed project has not" : `None of the ${h.length} closed projects`} finished ${g ? "on or before" : "after"} the planned date.` + (b.length ? `
${tableOf(["Project", "Planned", "Finished", ...(g ? [] : ["Days late"])], b.map(y => [y.name, dayText(y.end_date), dayText(y.actual_end_date), ...(g ? [] : [String(far(y))])]))}` : ""), `${b.length} project${b.length === 1 ? "" : "s"}`, "finished late");
    }
  }
  const conditions = [];
  asks.due && conditions.push([isOverdue, "past their planned finish"]);
  asks.late && conditions.push([h => h.workflow_stage === "approved" && metricsOf(h).schedule_flag === "delayed", "behind their plan"]);
  asks.time && conditions.push([h => h.workflow_stage === "approved" && metricsOf(h).schedule_flag === "on_time", "on schedule"]);
  asks.over && conditions.push([h => h.workflow_stage === "approved" && metricsOf(h).budget_flag === "over", "over budget"]);
  asks.within && conditions.push([h => h.workflow_stage === "approved" && metricsOf(h).budget_flag === "within", "within budget"]);
  asks.scope && conditions.push([h => !!h.scope_change, "with a changed scope"]);
  asks.pend && conditions.push([h => !!h.payments_pending, "with payments pending"]);
  asks.unstart && conditions.push([h => !h.actual_start_date && h.workflow_stage !== "closed", "that have not started"]);
  asks.begun && conditions.push([h => !!h.actual_start_date, "that have started"]);
  asks.act && conditions.push([h => h.workflow_stage === "approved" && !!h.actual_start_date, "in progress (approved and started)"]);
  asks.nochart && conditions.push([h => isApproved(h) && !charters.has(h.id), "without a charter in Documents"]);
  asks.chart && conditions.push([h => isApproved(h) && charters.has(h.id), "with a charter in Documents"]);
  if (asks.got) {
    const y = /payment/.test(asks.got[0]);
    conditions.push([h => +(y ? h.payments_made : h.amount_released) > 0, y ? "with payments made" : "with released budget"]);
  }
  if (asks.typ) {
    const y = /^(?:non|not|un)/.test(asks.typ[0]);
    conditions.push([h => notBudgeted(h) === y, y ? "that are not budgeted" : "that are budgeted"]);
  }
  if (asks.hasbac) conditions.push([h => isApproved(h) && h.bac > 0, "with an approved budget"]);
  const withManager = new Set(assignments.map(h => h.project_id));
  if (asks.noman) {
    if (isManager) return say("projects without a manager", "Every project you can see is assigned to you.", null, "without a manager");
    conditions.push([h => !withManager.has(h.id) && h.workflow_stage !== "closed", "with no project manager"]);
  }
  if (asks.hasman) conditions.push([h => withManager.has(h.id), "with a project manager"]);
  if (asks.norisk) {
    if (isManager) return say("risks", NO_RISKS_FOR_PM, null, "risks");
    const h = new Set(risks.map(b => b.project_id));
    conditions.push([b => !h.has(b.id), "without an open risk"]);
  }
  if (asks.care) {
    const h = new Set(risks.filter(b => /critical|high/.test(b.severity)).map(b => b.project_id));
    conditions.push([b => isOverdue(b) || b.workflow_stage === "approved" && (metricsOf(b).schedule_flag === "delayed" || metricsOf(b).budget_flag === "over") || h.has(b.id), isManager ? "behind their plan, over budget or past their planned finish" : "behind their plan, over budget, past their planned finish or with a high or critical risk"]);
  }
  const groupBy = asks.where && asks.where !== true && !found.site.size ? "site" : asks.who && !found.man.size && (/ (most|per|by|each|every|which (?:project )?managers?|how many (?:project )?managers?) /.test(asked) || limits.some(h => !h.prj) && / who (?:has|have|had|manages|runs|leads|handles|got) /.test(asked)) ? "person" : null,
    groupLimits = groupBy ? limits.filter(h => !h.prj) : [],
    projectLimits = limits.filter(h => !groupLimits.includes(h)),
    approvedIsLimit = limitedFields.has("appr") && !!asks.appr && !/project/.test(asks.appr[0]),
    asksApprovedSum = asks.appr && (asks.rel || asks.paid || asks.left || asks.unpaid || asks.share ? !/project/.test(asks.appr[0]) : asks.money && !span && !asks.cash && !/project/.test(asks.appr[0]) && (groupBy || !asks.big && !asks.small && !asks.count && !/ (which|list|show) /.test(asked))),
    stagesAsked = [],
    stageFlags = ["unsent", "sent", "fin", "exe", "mt", "review", "unappr", "appr", "closed"].filter(h => asks[h] && !(h === "appr" && (asksApprovedSum || approvedIsLimit)) && !(h === "closed" && span)),
    anySubmitted = asks.sent && stageFlags.length === 1 && !/ (?:at|stage|status) (?:the )?(?:stage |status )?(?:proposals?|pdds?) submitted /.test(asked);
  if (asks.sent && asks.unappr) stagesAsked.push("identified", "df_review", "ed_review", "mt_review");else if (stageFlags.length === 2 && stageFlags.includes("appr") && stageFlags.includes("closed") && !orKinds.has("stage") && !/ (?:approved|closed|finished|completed) and (?:the )?(?:approved|closed|finished|completed) projects? /.test(asked)) stagesAsked.push("closed");else if (anySubmitted) keep(h => h.workflow_stage !== "pdd_not_submitted", "that have submitted their proposal");else {
    const g = asks.sent && stageFlags.length > 1 && !asks.unsent ? stageFlags.filter(h => h !== "sent") : stageFlags;
    if (g.length > 1 && !orKinds.has("stage") && !andKinds.has("stage")) return cant("I can't answer that one: please ask about one stage at a time.");
    for (const h of g) stagesAsked.push(...{
      unsent: ["pdd_not_submitted"],
      sent: ["identified"],
      fin: ["df_review"],
      exe: ["ed_review"],
      mt: ["mt_review"],
      review: ["df_review", "ed_review", "mt_review"],
      unappr: ["pdd_not_submitted", "identified", "df_review", "ed_review", "mt_review"],
      appr: g.includes("closed") ? ["approved"] : ["approved", "closed"], // a closed project was approved too, as on the dashboard
      closed: ["closed"]
    }[h]);
  }
  const stages = [...new Set(stagesAsked)],
    nothingNarrowed = !tags.length && !conditions.length;
  if (stages.length) keep(h => stages.includes(h.workflow_stage), asks.sent && asks.unappr ? "with a submitted proposal, not approved yet" : asks.unappr ? "not approved yet" : asks.review && stages.length === 3 ? "under review (finance, executive or management)" : asks.appr && stages.length === 2 && stages.includes("approved") && stages.includes("closed") ? "at " + STAGE.approved : "at " + listOf(stages.map(h => STAGE[h])));
  if (asks.prio) {
    const h = /top|first|1st|high/.test(asks.prio[1]) ? ["top_priority", "1st"] : /second|2nd|medium/.test(asks.prio[1]) ? ["second_priority", "2nd"] : ["third_priority", "3rd"];
    keep(b => b.priority === h[0], `of ${h[1]} priority`);
  }
  const FIELD = {
      paid: ["payments_made", "paid"],
      rel: ["amount_released", "released"],
      req: ["su_requested_amount", "requested"],
      appr: ["bac", "approved"],
      rec: ["df_recommended_amount", "by finance recommendation"]
    },
    fieldWord = h => ({
      req: "requested",
      rel: "released",
      paid: "paid",
      appr: "of approved budget"
    })[h.f] || "of finance-recommended budget",
    limitText = h => `${h.up ? h.eq ? "at least" : "more than" : h.eq ? "at most" : "less than"} ${money(h.v * RATE)}`,
    withinLimit = (h, v) => h.up ? v > (h.eq ? h.v * RATE - 1 : h.v * RATE) : v < (h.eq ? h.v * RATE + 1 : h.v * RATE),
    sortField = asks.paid ? ["payments_made", "paid"] : asks.rel && !asks.left ? ["amount_released", "released"] : asks.req ? ["su_requested_amount", "requested"] : asks.appr && (asksApprovedSum || / approved (?:budget|amount|value)s? /.test(asked)) ? ["bac", "approved"] : ["df_recommended_amount", "by finance recommendation"];
  const asksPayments = !!asks.paid && / payments? /.test(asked) && !/ projects? /.test(asked) && !groupBy && !named && !!(limited || asks.big || asks.small);
  sortedBy.k = sortField[0];
  let nothingYet = [];
  if (limited && !asksPayments) {
    if (asks.left || asks.unpaid) return cant("I can't answer that one.");
    const f12 = h => FIELD[h.f] || sortField,
      gr2 = [];
    for (const h of projectLimits) {
      const b = f12(h),
        y = gr2.find(v => v[0] === b);
      y ? y[1].push(h) : gr2.push([b, [h]]);
    }
    for (const [b, h] of gr2) {
      const y = b[0] !== "df_recommended_amount",
        v = x => b[0] !== "bac" || isApproved(x);
      if (y && h.every(x => !x.up)) nothingYet = picked.filter(x => v(x) && !(+x[b[0]] > 0)).map(x => [x, b]);
      if (y && h.every(x => !x.up) && gr2.length > 1) nothingYet = nothingYet.filter(([x]) => gr2.every(([z, w]) => z === b || w.every(k => withinLimit(k, +x[z[0]] || 0))));
      keep(x => v(x) && (!y || x[b[0]] > 0) && h.every(k => withinLimit(k, +x[b[0]] || 0)), `${y ? "with" : "of"} ${h.map(limitText).join(" and ")} ${b[1]}`);
    }
    const un2 = ["rel", "paid", "req"].filter(h => asks[h] && !limitedFields.has(h));
    if (un2.length) {
      for (const h of limitedFields) if (asks[h] && !un2.includes(h)) asks[h] = null;
    }
  }
  const limitColumns = limited && !asksPayments ? [...new Set(projectLimits.map(h => FIELD[h.f] || sortField))].filter(h => h[0] !== "df_recommended_amount") : [],
    asksOtherFigure = ["rel", "paid", "req"].some(h => asks[h] && !limitedFields.has(h)) || asks.appr && !approvedIsLimit && asksApprovedSum;
  sortedBy.n = limitColumns.length > 0 && !asksOtherFigure;
  const progressAll = conditions.length > 0 || !!span && !!(asks.begin || asks.end || asks.closed),
    progressOn = !!progressLimit && (progressAll || !!span || limitColumns.length > 0 || asksOtherFigure || !!(asks.money || asks.req || asks.rel || asks.paid || asks.left || asks.unpaid || asks.risk || asks.cash || asks.big || asks.small || asks.who || asks.where && !found.site.size || asks.share || asks.news)),
    progressOk = b => (progressLimit.up || progressAll || isApproved(b)) && (progressLimit.up ? (b.pct_complete || 0) > (progressLimit.eq ? progressLimit.v - 0.5 : progressLimit.v) : (b.pct_complete || 0) < (progressLimit.eq ? progressLimit.v + 0.5 : progressLimit.v));
  if (progressOn) nothingYet = nothingYet.filter(([b]) => progressOk(b));
  if (progressOn) keep(b => (progressLimit.up || progressAll || isApproved(b)) && (progressLimit.up ? (b.pct_complete || 0) > (progressLimit.eq ? progressLimit.v - 0.5 : progressLimit.v) : (b.pct_complete || 0) < (progressLimit.eq ? progressLimit.v + 0.5 : progressLimit.v)), `that are ${progressLimit.up || progressAll ? "" : "approved and "}${progressLimit.up ? progressLimit.eq ? "at least" : "more than" : progressLimit.eq ? "at most" : "less than"} ${progressLimit.v}% complete`);
  if (conditions.length) {
    const h = orKinds.has("cond");
    if (nothingYet.length) nothingYet = nothingYet.filter(([b]) => h ? conditions.some(([y]) => y(b)) : conditions.every(([y]) => y(b)));
    keep(b => h ? conditions.some(([y]) => y(b)) : conditions.every(([y]) => y(b)), conditions.map(b => b[1]).join(h ? " or " : " and "));
  }
  const tagsText = () => tags.filter(b => b && !conditions.some(h => h[1] === b)).map(b => " " + b).join(""),
    labelText = h => `${h || (found.full.length > 1 ? found.full.length > 4 ? "these projects" : listOf([...new Set(found.full.map(b => b.name))]) : asks.inv ? "investment projects" : "projects")}${tags.filter(Boolean).map(b => " " + b).join("")}`,
    the = found.full.length > 1 ? "" : "the ",
    countOf = h => `${h} project${h === 1 ? "" : "s"}`,
    scopeNote = asks.inv ? "outside the capital portfolio" : void 0,
    total = (h, b) => sumOf(h, y => y[b]);
  if (replay && !tags.length && !conditions.length && !Object.keys(asks).some(h => asks[h]) && !howMany && !limited && !thisYear && !/ (total|totals|overall|capex|portfolio|projects?) /.test(asked)) return cant("");
  if (replay && asks.risk && !asks.care && !asks.cat && !asks.mon && !groupBy && !isManager && !span) {
    const b = ["critical", "high", "medium", "low"].filter(x => asked.includes(` ${x} `)),
      w = picked.filter(y => risks.some(x => x.project_id === y.id && (!b.length || b.includes(x.severity))));
    if (w.length === 1) return remember({
      P: w,
      one: true,
      st: stages.length > 0
    });
  }
  if (asksPayments) {
    if (asks.rel || asks.req || asks.left || asks.unpaid || asks.cash || progressLimit || conditions.length || asks.money && / how much /.test(asked) || asksAny("who", "news", "risk", "share", "prog", "stage", "health", "care", "long", "begin", "end", "when") || asks.where && !found.site.size) return cant("I can't answer that one.");
    if (replay) return remember({
      P: null,
      other: true
    });
    const h = paymentsOf(picked).filter(y10 => limits.every(v => withinLimit(v, paidOut(y10)))).sort((b10, y10) => asks.small ? paidOut(b10) - paidOut(y10) : paidOut(y10) - paidOut(b10)),
      top1 = !limited && !/ payments /.test(asked),
      b = limited ? h : h.slice(0, howMany || (top1 ? 1 : 5)),
      y = v => visible.find(x => x.id === v.project_id)?.name || "—";
    return say(`${limited ? `payments of ${limits.map(limitText).join(" and ")}` : top1 ? `the ${asks.small ? "smallest" : "largest"} payment` : `the ${b.length} ${asks.small ? "smallest" : "largest"} payments`}${span ? " " + periodText() : ""}${tags.length || asks.inv ? " on " + labelText() : ""}`, !b.length ? "_None._" : top1 ? `**${money(paidOut(b[0]))}** was paid on **${y(b[0])}** on ${dayText(b[0].paid_on)}.` : `**${b.length} payment${b.length === 1 ? "" : "s"}** on ${countOf(new Set(b.map(v => v.project_id)).size)}, ${money(sumOf(b, v => paidOut(v)))} in all.

${tableOf(["Project", "Paid on", "Paid"], b.slice(0, 20).map(v => [y(v), dayText(v.paid_on), money(paidOut(v))]))}${b.length > 20 ? "\n\nThese are the 20 largest." : ""}`, top1 && b.length ? money(paidOut(b[0])) : `${b.length} payment${b.length === 1 ? "" : "s"}`, "payments made", scopeNote, false);
  }
  if (replay && (!asks.big && !asks.small || asks.risk || asks.news || asks.cash || asks.health || groupBy) && !(span && (asks.begin || asks.end || asks.when || asks.closed))) return remember({
    news: !!asks.news && !span,
    loose: !!(asks.risk || asks.news || asks.cash || asks.plan || asks.health || span || groupBy),
    per: groupBy,
    st: stages.length > 0
  });
  if (asks.paid && asks.count && !span && / how many payments? /.test(asked)) {
    if (limited || howMany || asks.rel || asks.left || asks.unpaid || asksAny("big", "small", "who", "req", "news", "risk", "share", "prog", "stage", "health", "care", "long", "begin", "end", "when", "cash") || asks.where && !found.site.size) return cant("I can't answer that one.");
    const h = paymentsOf(picked);
    return say(`number of payments made${tags.length || asks.inv ? " on " + labelText() : ""}`, `**${h.length} payment${h.length === 1 ? "" : "s"}** on ${countOf(new Set(h.map(y => y.project_id)).size)}, ${money(sumOf(h, y => paidOut(y)))} in all.`, `${h.length} payment${h.length === 1 ? "" : "s"}`, "payments made", scopeNote);
  }
  if ((asks.paid || asks.rel) && !asks.left && !asks.unpaid && (isPastPeriod() || asks.paid && !span && !asks.cash && / (?:monthly|(?:per|by|each|every) month) /.test(asked) && !/ (?:planned|plan|plans) /.test(asked))) {
    if (asks.paid && asks.rel || limited || asksAny("big", "small", "who", "req", "news", "risk", "share", "prog", "stage", "health", "care", "long") || asks.where && !found.site.size) return cant("I can't answer that one.");
    const on0 = tags.length || asks.inv ? " on " + labelText() : "";
    if (!span) {
      const h10 = paymentsOf(picked),
        b10 = [...new Set(h10.map(y => y.paid_on.slice(0, 7)))].sort();
      return say(`payments made by month${on0}`, `**${money(sumOf(h10, y => paidOut(y)))}** paid in all.
${tableOf(["Month", "Paid"], b10.map(y => [`${capital(MONTHS[+y.slice(5, 7) - 1])} ${y.slice(0, 4)}`, money(sumOf(h10.filter(v => v.paid_on.startsWith(y)), v => paidOut(v)))]))}`, money(sumOf(h10, y => paidOut(y))), "payments made", scopeNote, false);
    }
    if (asks.paid) {
      const h10 = paymentsOf(picked),
        b10 = sumOf(h10, y10 => paidOut(y10)),
        y = [...new Set(h10.map(v => v.project_id))].map(v => [visible.find(x => x.id === v)?.name || "—", sumOf(h10.filter(x => x.project_id === v), x => paidOut(x))]).sort((v, x) => x[1] - v[1]);
      return say(`payments made ${periodText()}${on0}`, h10.length ? `**${money(b10)}** paid on ${countOf(y.length)}, in ${h10.length} payment${h10.length === 1 ? "" : "s"}.
${tableOf(["Project", "Paid"], y.map(v => [v[0], money(v[1])]))}` : `Nothing was paid ${periodText()}${on0}.`, asks.count || / which projects? /.test(asked) ? / projects? /.test(asked) && !/ how many payments? /.test(asked) ? countOf(y.length) : `${h10.length} payment${h10.length === 1 ? "" : "s"}` : money(b10), "payments made", scopeNote, false);
    }
    const h = releasedIn(picked).sort((b10, y) => y.amount_released - b10.amount_released),
      b = sumOf(h, y => y.amount_released);
    return say(`budget released ${periodText()}${on0}`, h.length ? `**${money(b)}** released on ${countOf(h.length)}.
${tableOf(["Project", "Release date", "Released"], h.map(y => [y.name, dayText(y.budget_release_date), money(y.amount_released)]))}` : `Nothing was released ${periodText()}${on0}.`, asks.count || / which projects? /.test(asked) ? countOf(h.length) : money(b), "budget released", scopeNote, false);
  }
  if (limitColumns.length && !asksOtherFigure && !groupBy) {
    if (span || asksAny("who", "big", "small", "prog", "news", "cash", "risk", "share", "health", "plan", "begin", "end", "when", "long") || asks.where && !found.site.size) return cant("I can't answer that one.");
    const f02 = limitColumns[0],
      h = [...picked].sort((b, y) => y[f02[0]] - b[f02[0]]),
      w = [...new Set(nothingYet.map(x => x[0]))],
      z = nothingYet[0]?.[1][1];
    return say(labelText(), `**${countOf(h.length)}**${h.length ? `, ${money(total(h, f02[0]))} ${f02[1]}` : ""}.${w.length ? ` ${w.length > 3 ? `${w.length} more projects` : listOf(w.map(x => x.name))} ${w.length === 1 ? "has" : "have"} nothing ${z} yet.` : ""}` + (h.length ? `
${tableOf(["Project", ...(limitColumns.length > 1 ? [] : [inVisitorWords("Campus")]), "Stage", ...limitColumns.map(b => capital(b[1]))], h.map(b => [b.name, ...(limitColumns.length > 1 ? [] : [b.campus || "—"]), stageOf(b), ...limitColumns.map(y => money(b[y[0]]))]))}` : ""), countOf(h.length), "list", scopeNote);
  }
  if ((asks.share || / percent(age)? /.test(asked) && !asks.prog && !progressLimit) && !named) {
    const m = / of (?:the |all |our )?(?:total )?(?:finance |df |su )?(approved|recommended|requested|released)(?= )/.exec(asked),
      y = {
        approved: ["bac", "approved"],
        recommended: ["df_recommended_amount", "finance-recommended"],
        requested: ["su_requested_amount", "requested"],
        released: ["amount_released", "released"]
      },
      u = asks.paid ? ["payments_made", "paid"] : asks.rel && m?.[1] !== "released" ? y.released : asks.appr && m && m[1] !== "approved" ? y.approved : null,
      w = m ? y[m[1]] : asks.paid ? / of (?:the |our |all )?(?:total |whole |entire )?budgets? /.test(asked) ? y.approved : y.released : asks.rel ? y.approved : null;
    if (!u || !w || conditions.length || stages.length || limited || span || howMany || asksAny("who", "big", "small", "news", "risk", "count", "left", "unpaid", "when") || asks.where && !found.site.size) return cant("I can't answer that one.");
    const h = w[0] === "bac" ? picked.filter(isApproved) : picked,
      b = total(h, w[0]),
      v = u[0] === "bac" ? total(h.filter(isApproved), "bac") : total(h, u[0]);
    if (!b) return cant("I can't answer that one.");
    return say(`share of the ${w[1]} budget that is ${u[1]}${tags.length ? ", " + labelText() : ""}`, `**${Math.round(v / b * 100)}%**: ${money(v)} of the ${money(b)} ${w[1]}${h.length < picked.length ? ` on ${h.length} approved projects` : ""}.`, `${Math.round(v / b * 100)}%`, "share", scopeNote);
  }
  const compareBy = found.site.size > 1 ? "site" : found.man.size > 1 ? "person" : null,
    FIGURES = {
      n: ["Projects", h => h.length],
      rec: ["Finance recommended", h => total(h, "df_recommended_amount")],
      rel: ["Released", h => total(h, "amount_released")],
      req: ["Requested", h => total(h, "su_requested_amount")],
      appr: ["Approved budget", h => total(h.filter(isApproved), "bac")],
      paid: ["Paid", h => total(h, "payments_made")]
    },
    groups = h => {
      const b = new Map();
      for (const y of picked) for (const v of h === "site" ? [y.campus || "—"] : assignments.filter(x => x.project_id === y.id).map(x => managers.find(w => w.id === x.user_id)?.full_name).filter(x => x && (compareBy !== "person" || managers.some(w => w.full_name === x && found.man.has(w.id))))) b.has(v) ? b.get(v).push(y) : b.set(v, [y]);
      return [...b];
    },
    // At most four columns: the panel is narrow, and a fifth would break the words.
    groupTable = (h, b0, y, b = b0.length < 4 ? b0 : b0.filter(w => w !== "n").slice(-3)) => tableOf([y, ...b.map(v => FIGURES[v][0])], h.map(([v, x]) => [v, ...b.map(w => w === "n" ? String(x.length) : money(FIGURES[w][1](x)))]));
  if (compareBy && !named && !limited && (/ (compare|versus|vs|difference|between|than|more|most|less|fewer|better|higher|larger|bigger|largest|highest) /.test(rest) || asks.big || asks.where || asks.who && / who /.test(asked) && orKinds.has(compareBy))) {
    if (span || asksAny("small", "prog", "news", "cash", "risk", "share", "health", "plan", "begin", "end", "when", "long", "left", "unpaid", "prioq")) return cant("I can't answer that one.");
    const low = question.toLowerCase(),
      at0 = h10 => {
        const b10 = wordsOf(h10).map(y10 => low.indexOf(y10)).filter(y10 => y10 >= 0);
        return b10.length ? Math.min(...b10) : 999;
      },
      h = [...(compareBy === "site" ? found.site : managers.filter(b10 => found.man.has(b10.id)).map(b10 => b10.full_name))].sort((b10, y10) => at0(b10) - at0(y10)),
      b = groups(compareBy),
      y = h.map(v10 => b.find(x => x[0] === v10) || [v10, []]),
      v = ["n", ...(asks.req ? ["req"] : []), "rec", "appr", "rel", ...(asks.paid ? ["paid"] : [])];
    return say(`${listOf(h)} side by side${tags.filter(Boolean).slice(1).map(x => " " + x).join("")}`, h.length < 4 ? tableOf([compareBy === "site" ? inVisitorWords("Campus") : "Project manager", ...h], v.map(w => [FIGURES[w][0], ...y.map(([, x]) => w === "n" ? String(x.length) : money(FIGURES[w][1](x)))])) : groupTable(y, v, compareBy === "site" ? inVisitorWords("Campus") : "Project manager"), null, "compare");
  }
  if (nth && (asks.rel || asks.paid || asks.req || asks.risk || groupBy)) return cant("I can't answer that one.");
  if (asks.risk && !asks.care) {
    if (isManager) return say("risks", NO_RISKS_FOR_PM, null, "risks");
    if (asks.unpaid || asks.req || asks.rel || asks.paid || asks.left || asks.news || asks.cash || span || asks.where && !found.site.size || asksAny("small", "prog", "begin", "end", "when") || asks.money && !/ how much /.test(asked)) return cant("I can't answer that one.");
    if (/ (most|fewest|least) /.test(asked) && !/ most (serious|severe|critical) /.test(asked)) {
      if (asks.cat || asks.where || asks.who || asks.sev || asks.small || !/ most /.test(asked)) return cant("I can't answer that one.");
      const m = new Map();
      for (const x10 of risks) picked.some(w5 => w5.id === x10.project_id) && m.set(x10.project_id, (m.get(x10.project_id) || 0) + 1);
      const g = [...m].map(([x10, v10]) => [picked.find(w5 => w5.id === x10).name, v10]).sort((x10, v10) => v10[1] - x10[1]),
        z = g.filter(x10 => x10[1] === g[0][1]);
      basis.projects = 0;
      basis.risks = risks.length;
      if (g.length > 1 && z.length === g.length) return say(`projects by number of open risks${tags.length ? ", " + labelText() : ""}`, `No project stands out: ${g.length * g[0][1]} open risks on ${g.length} projects, ${g[0][1] === 1 ? "one" : g[0][1]} each.`, null, "open risks");
      return say(`projects by number of open risks${tags.length ? ", " + labelText() : ""}`, g.length ? `**${z.length > 3 ? z.length + " projects" : listOf(z.map(x10 => x10[0]))}** ${z.length > 1 ? "have" : "has"} the most open risks (${g[0][1]}${z.length > 1 ? " each" : ""}).

${tableOf(["Project", "Open risks"], g.slice(0, Math.max(5, z.length)).map(x10 => [x10[0], String(x10[1])]))}` : "No open risks are recorded.", null, "open risks");
    }
    const kd2 = asks.cat && {
        finance: "financial",
        budget: "financial",
        cost: "financial",
        supplier: "vendor"
      }[asks.cat[1]] || asks.cat?.[1],
      h = new Set(picked.map(x10 => x10.id)),
      b = asks.sev ? SEVERITIES.filter(x10 => new RegExp(`\\b${x10}\\b`).test(asked)) : / (critical) /.test(asked) ? ["critical"] : null,
      y = risks.filter(x10 => (!tags.length && !asks.inv || h.has(x10.project_id)) && (!b || b.includes(x10.severity)) && (!kd2 || x10.category === kd2) && (!asks.mon || x10.status === "monitoring")).sort((x10, v10) => SEVERITIES.indexOf(x10.severity) - SEVERITIES.indexOf(v10.severity)),
      v = x10 => y.filter(w5 => w5.severity === x10).length,
      x = y.filter(w5 => /critical|high/.test(w5.severity)),
      w = howMany ? y.slice(0, howMany) : b || y.length <= 6 ? y : x,
      z0 = asks.mon ? "monitored" : "open",
      // A question for one level is answered, and a graver risk of the same place is not left unsaid.
      above = b && !howMany ? risks.filter(z => (!tags.length && !asks.inv || h.has(z.project_id)) && !b.includes(z.severity) && SEVERITIES.indexOf(z.severity) < Math.min(...b.map(s => SEVERITIES.indexOf(s)))) : [],
      graver = above.length && above.length <= 3 ? `\n\nGraver than these: ${listOf(above.map(z => `“${z.title}” (${z.project_name || "—"}, ${z.severity})`))}.` : above.length ? `\n\nGraver than these are ${above.length} more: ${listOf(SEVERITIES.filter(s => above.some(z => z.severity === s)).map(s => `${above.filter(z => z.severity === s).length} ${s}`))}.` : "";
    basis.projects = 0;
    basis.risks = risks.length;
    return say(`${b ? b.join(" and ") + " " : ""}${kd2 ? kd2 + " " : ""}${z0} risks${howMany ? ", the " + howMany + " most severe" : ""}${tags.length ? " on " + labelText() : ""}`, !y.length && b ? `**No ${b.join(" or ")} risk** is ${z0}.${graver.replace("Graver than these", "Open there")}` : `${y.length} ${z0} risk${y.length === 1 ? "" : "s"}: ${SEVERITIES.filter(v).map(z => `${v(z)} ${z}`).join(", ") || "none"}.` + (w.length ? `${howMany && w.length < y.length ? ` The first ${howMany} by severity:` : w === x && w !== y ? " The critical and high ones:" : ""}
${tableOf(["Risk", "Project", "Severity", "Owner"], w.map(z => [z.title, z.project_name || "—", z.severity, z.owner || "—"]))}` : "") + graver, howMany ? null : `${y.length} risk${y.length === 1 ? "" : "s"}`, "open risks");
  }
  if ((asks.cash || asks.plan || asks.paid && span && span.from > today.slice(0, 7) || asks.money && span && !asks.paid) && !asks.rel && !asks.due && !asks.begin && !asks.end && !conditions.length) {
    if (isManager) return say("the cash-flow plan", "The monthly cash-flow plan is kept by the PMO and is not part of a project manager's view.", null, "cash-flow plan");
    if (!span && thisNextLast || span && !span.one || asks.where && !found.site.size || asksAny("who", "small", "prog", "news", "left")) return cant("I can't answer that one.");
    const h = new Set(picked.map(x10 => x10.id)),
      b = (tables.project_cashflows || []).filter(x10 => (tags.length ? h.has(x10.project_id) : x10.bucket !== "investment") && (!span || String(x10.month).startsWith(span.from.slice(0, 7))));
    if (asks.inv || !span && !asks.cash && (!asks.plan || / projects? /.test(asked) && !/ (month|months|monthly|spending|budget) /.test(asked)) || asksAny("rec", "req", "stage", "health", "share", "unpaid", "prioq")) return cant("I can't answer that one.");
    if (!b.length) return say(`cash-flow plan${span ? " for " + span.name : ""}${tags.length ? ", " + labelText() : ""}`, span ? `Nothing is planned for ${span.name}. The plan runs from ${capital(MONTHS[6])} 2026 to ${capital(MONTHS[5])} 2027.` : "No cash flow is planned.", null, "cash-flow plan");
    const y = x10 => {
        const v10 = new Map();
        for (const w of b) {
          const z = x10(w);
          v10.set(z, (v10.get(z) || 0) + Number(w.amount || 0));
        }
        return [...v10];
      },
      v = sumOf(b, x10 => x10.amount),
      x = span ? y(w => w.project_name).sort((w, z) => z[1] - w[1]) : y(w => String(w.month).slice(0, 7)).sort();
    basis.projects = 0;
    basis.cashflow_months = new Set((tables.project_cashflows || []).map(w => String(w.month).slice(0, 7))).size;
    return say(`cash-flow plan${span ? " for " + span.name : " by month"}${tags.length ? ", " + labelText() : ""}`, span ? `**${money(v)}** planned on ${countOf(x.length)}.
${tableOf(["Project", "Planned"], x.slice(0, 6).map(([w, z]) => [w, money(z)]))}` + (x.length > 6 ? `
These are the 6 largest.` : "") : `**${money(v)}** planned in all${asks.big || / most /.test(asked) ? (w => `; most in ${capital(MONTHS[+w[0].slice(5, 7) - 1])} ${w[0].slice(0, 4)} (${money(w[1])})`)([...x].sort((w, z) => z[1] - w[1])[0]) : ""}.
${tableOf(["Month", "Planned"], x.map(([w, z]) => [`${capital(MONTHS[+w.slice(5, 7) - 1])} ${w.slice(0, 4)}`, money(z)]))}`, money(v), "cash-flow plan");
  }
  if (asks.news && asks.stage && asks.stage !== true && / (chang|mov)/.test(asked)) {
    if (stages.length || conditions.length || asks.prio || limited || howMany || asksAny("who", "big", "small", "money", "rel", "paid", "left", "unpaid", "begin", "end", "when", "risk")) return cant("I can't answer that one.");
    const h = new Set(picked.map(x => x.id)),
      b = visibleRows("activity_log", tables.activity_log || [], tables, me).filter(w => w.action === "stage_changed" && (tags.length ? h.has(w.entity_id) : visible.some(z => z.id === w.entity_id)) && (!span || w.created_at.slice(0, 10) >= span.from && w.created_at.slice(0, 10) <= span.to)).sort((w, z) => z.created_at.localeCompare(w.created_at)),
      y = b.slice(0, span ? 20 : 8),
      np2 = countOf(new Set(b.map(w => w.entity_id)).size);
    return say(`changes of stage${span ? " " + (span.one ? "in " + span.name : span.name) : ", the latest first"}${tags.length ? " on " + labelText() : ""}`, b.length ? `${span ? `**${b.length}** change${b.length === 1 ? "" : "s"} of stage on ${np2}.
` : asks.count ? `**${b.length}** changes of stage on **${np2}**.
` : ""}${tableOf(["Date", "Project", "Now at"], y.map(w => {
      const z = /-> *(\w+)/.exec(w.summary || "")?.[1];
      return [dayText(w.created_at), visible.find(x => x.id === w.entity_id)?.name || "—", STAGE[z] || z || "—"];
    }))}` : "No change of stage is recorded in that time.", asks.count && / how many (?:[a-z]+ )?projects? /.test(asked) ? np2 : span || asks.count ? `${b.length} change${b.length === 1 ? "" : "s"}` : null, "changes of stage");
  }
  if (asks.news && !stages.length) {
    if (/ (most|least|fewest) /.test(asked) || asks.rel || asks.paid || asks.money || asks.where && !found.site.size || asksAny("small", "left")) return cant("I can't answer that one.");
    const h = new Set(picked.map(x10 => x10.id)),
      b = x10 => (!tags.length || h.has(x10)) && visible.some(w => w.id === x10),
      y = x10 => !span || x10.slice(0, 10) >= span.from && x10.slice(0, 10) <= span.to,
      v = visibleRows("comments", tables.comments || [], tables, me).filter(x10 => b(x10.project_id) && y(x10.created_at)).sort((x10, w) => w.created_at.localeCompare(x10.created_at)),
      x = visibleRows("activity_log", tables.activity_log || [], tables, me).filter(w => w.action === "stage_changed" && b(w.entity_id) && y(w.created_at)).sort((w, z) => z.created_at.localeCompare(w.created_at)),
      pn2 = w => visible.find(z => z.id === w)?.name || "—",
      L = span ? 8 : 5;
    return say(`${span ? "updates " + (span.one ? "in " + span.name : span.name) : "the latest updates"}${tags.length ? " on " + labelText() : ""}`, (v.length ? `${span || asks.count ? `**${v.length}** update${v.length === 1 ? "" : "s"}${v.length > L ? `; the latest ${L}` : ""}:` : "The latest updates:"}
${tableOf(["Date", "Project", "Update"], v.slice(0, L).map(w => [dayText(w.created_at), pn2(w.project_id), `${w.author_name}: ${clip(quoted(w.body))}`]))}` : span ? "There are no updates in that time." : "There are no updates yet.") + (x.length ? `
Latest changes of stage:
${tableOf(["Date", "Project", "Now at"], x.slice(0, L).map(w => {
      const z = /-> *(\w+)/.exec(w.summary || "")?.[1];
      return [dayText(w.created_at), pn2(w.entity_id), STAGE[z] || z || "—"];
    }))}` : ""), span || asks.count ? `${v.length} updates` : null, "updates");
  }
  if ((asks.begin || asks.end || asks.when || asks.closed) && span && !asks.rel) {
    if (asks.begin && (asks.end || asks.closed) || asksAny("who", "big", "small", "paid", "left", "unpaid", "prog", "care", "req", "long")) return cant("I can't answer that one.");
    const was = !stillToCome && !/ (?:will|should|shall|to be|going to|planned|plan|plans|expected|due|scheduled|supposed|must) /.test(asked) && (span.from ? span.from <= today : span.to <= month(thisYearNo, thisMonthNo).to || inThePast || / already /.test(asked)),
      gone = was && !asks.begin && !!(asks.closed || / (ended|delivered) /.test(asked) || inThePast),
      went = was && !!asks.begin && / (started|began|begun|commenced|did|kicked) /.test(asked),
      h = gone ? "actual_end_date" : went ? "actual_start_date" : asks.begin ? "start_date" : "end_date";
    if (stillToCome) keep(b => asks.begin ? !b.actual_start_date : !b.actual_end_date && b.workflow_stage !== "closed", asks.begin ? "not started yet" : "not finished yet");
    keep(b => b[h] && b[h] >= span.from && b[h] <= span.to, `${gone ? "that finished" : went ? "that started" : "with a planned " + (asks.begin ? "start" : "finish")} ${span.one ? "in " + span.name : span.name.replace(/^\d{4}$/, "in $&")}`);
    picked = [...picked].sort((b, y) => b[h].localeCompare(y[h]));
    if (replay) return remember({
      st: stages.length > 0
    });
    const m = asks.money && picked.length ? money(total(picked, "df_recommended_amount")) : "";
    return say(labelText(), `**${countOf(picked.length)}**${m ? `, ${m} finance-recommended` : ""}.` + (picked.length ? `
${tableOf(["Project", inVisitorWords("Campus"), gone ? "Finished" : went ? "Started" : asks.begin ? "Planned start" : "Planned finish", m ? "Finance recommended" : "Stage"], picked.map(b => [b.name, b.campus || "—", dayText(b[h]), m ? money(b.df_recommended_amount) : stageOf(b)]))}` : ""), m && !asks.count ? m : countOf(picked.length), "planned dates", scopeNote);
  }
  if (!span && !conditions.length && (asks.begin || asks.end || asks.when) && tags.length && !asks.rel && !asks.paid && !asks.left && !asks.unpaid && !asks.long && !asksAny("who", "big", "small") && picked.some(b => b[asks.begin ? "actual_start_date" : "actual_end_date"]) && (/ (?:did|was|were|started|finished|ended|closed|completed) /.test(asked) || / (?:have|has) (?:they|it|those|these) /.test(asked))) {
    const h = asks.begin ? ["start_date", "actual_start_date", "Planned start", "Started"] : ["end_date", "actual_end_date", "Planned finish", "Finished"];
    return say(`dates of ${the}${labelText()}`, tableOf(["Project", h[2], h[3]], [...picked].sort((b, y) => String(b[h[1]] || "9").localeCompare(String(y[h[1]] || "9"))).map(b => [b.name, dayText(b[h[0]]), b[h[1]] ? dayText(b[h[1]]) : "not yet"])), null, "planned dates", scopeNote);
  }
  if (!span && !conditions.length && (asks.begin || asks.end || asks.when) && tags.length && !asks.rel && !asks.paid && !asks.left && !asks.unpaid && !asks.long && !asksAny("who", "big", "small")) return say(`planned dates of ${the}${labelText()}`, picked.length ? tableOf(["Project", "Planned start", "Planned finish", "Done"], picked.map(b => [b.name, dayText(b.start_date), dayText(b.end_date), b.pct_complete == null ? "—" : `${b.pct_complete || 0}%`])) : projectTable(picked), null, "planned dates", scopeNote);
  if (span || soon || asks.long || asks.when || (asks.begin || asks.end) && !conditions.length) return cant("I can't answer that one.");
  const figuresAsked = [asks.rel, asks.paid, asks.left, asks.unpaid, asks.req, asks.ac, asks.redn].filter(Boolean).length;
  if (asks.who && (conditions.length || stages.length || asks.prio || limited || asks.inv) && !asks.noman && !found.man.size && !figuresAsked && !asks.big && !asks.small && !groupBy || asks.who && context && !groupBy && !figuresAsked && !asks.big && !asks.small && !found.man.size) return say(`project manager${picked.length === 1 ? "" : "s"} of ${the}${labelText()}`, picked.length ? tableOf(["Project", "Project manager"], picked.map(h => [h.name, managersOf(h) || "none"])) : projectTable(picked), null, "project managers", scopeNote);
  if (/ percent(age)? /.test(asked) && !figuresAsked && !asks.prog && !progressLimit) return cant("I can't answer that one.");
  if (asks.care && !figuresAsked && !groupBy && !asksAny("small", "money")) {
    const h = [...picked].sort((b, y) => y.df_recommended_amount - b.df_recommended_amount);
    return say(labelText(), h.length ? tableOf(["Project", inVisitorWords("Campus"), "Why"], h.map(b => [b.name, b.campus || "—", [isOverdue(b) ? "past its planned finish" : b.workflow_stage === "approved" && metricsOf(b).schedule_flag === "delayed" && "behind its plan", b.workflow_stage === "approved" && metricsOf(b).budget_flag === "over" && "over budget", ...SEVERITIES.slice(0, 2).map(y => risks.some(v => v.project_id === b.id && v.severity === y) && y + " risk")].filter(Boolean).join(", ")])) : projectTable(h), countOf(h.length), "projects that need attention", scopeNote);
  }
  if ((asks.late || asks.due) && conditions.length === 1 && !figuresAsked && !groupBy && !asksAny("big", "small", "money")) {
    const h = [...picked].sort((b10, y) => String(b10.end_date).localeCompare(String(y.end_date))),
      b = h.filter(isOverdue);
    return say(labelText(), h.length ? (asks.late ? `**${countOf(h.length)}** ${h.length === 1 ? "has" : "have"} less work done than planned by today${b.length ? `; ${b.length < h.length ? `${b.length} of them ${b.length === 1 ? "is" : "are"}` : h.length === 1 ? "it is" : "all of them are"} past the planned finish` : ""}.
` : "") + tableOf(["Project", "Finish", "Done", "How late"], h.map(y => [y.name, dayText(y.end_date), y.pct_complete == null ? "—" : `${y.pct_complete || 0}%`, lateBy(y)])) : (asks.due ? `No project${tagsText()} is past its planned finish.` : `No project${tagsText()} is behind its plan.`) + ((v, x) => v && !tagsText() ? ` ${v === 1 ? "1 approved project has" : v + " approved projects have"} no planned ${x ? "finish" : "dates"}, so I can't tell for ${v === 1 ? "it" : "them"}.` : "")(capex.filter(v => v.workflow_stage === "approved" && (!v.end_date || !asks.due && !v.start_date)).length, asks.due), countOf(h.length), asks.due ? "past their planned finish" : "behind their plan", scopeNote);
  }
  if (asks.typ && conditions.length === 1 && !figuresAsked && !groupBy && !asksAny("big", "small")) {
    const h = picked.filter(isApproved);
    return say(labelText(), `**${countOf(picked.length)}** ${picked.length === 1 ? "is" : "are"} ${/^(?:non|not|un)/.test(asks.typ[0]) ? "not " : ""}budgeted. ${h.length} of them ${h.length === 1 ? "is" : "are"} approved or closed, with **${money(sumOf(h, b => b.bac))}** approved.

${projectTable(picked)}`, asks.money && !asks.count ? money(sumOf(picked, b => b.df_recommended_amount)) : countOf(picked.length), "projects", scopeNote);
  }
  const rounded = h => Math.round((+h || 0) / RATE / 100) * 100 * RATE;
  if ((asks.over || asks.within) && conditions.length === 1 && !figuresAsked && !groupBy && !asksAny("big", "small")) return say(labelText(), picked.length ? (asks.over ? `**${countOf(picked.length)}** ${picked.length === 1 ? "has" : "have"} spent more than the work done so far is worth by the plan: ${money(sumOf(picked, h => rounded(h.actual_cost) - rounded(metricsOf(h).earned_value)))} more.
` : "") + tableOf(["Project", "Spent", "Work done", "CPI"], picked.map(h => [h.name, money(h.actual_cost), money(metricsOf(h).earned_value), String(metricsOf(h).cpi ?? "—")])) : asks.over ? `No project${tagsText()} is over budget.` + (v => v && !tagsText() ? ` ${v === 1 ? "1 approved project has" : v + " approved projects have"} no costs or no approved budget recorded, so I can't tell for ${v === 1 ? "it" : "them"}.` : "")(capex.filter(v => v.workflow_stage === "approved" && (v.pct_complete > 0 || v.actual_start_date) && (!(+v.actual_cost > 0) || !(+v.bac > 0))).length) : projectTable(picked), countOf(picked.length), asks.over ? "over budget" : "within budget", scopeNote);
  if (asks.prog && !asks.share && !conditions.length && !figuresAsked && !groupBy && (asks.big || asks.small) && / (top|largest|biggest|smallest|cheapest|costliest|expensive|large|big|small)(?: \d+| [a-z]+)? projects? /.test(asked)) {
    const h = [...picked].sort((b, y) => (y.df_recommended_amount - b.df_recommended_amount) * (asks.small ? -1 : 1)).slice(0, Math.min(howMany || (/ projects /.test(asked) ? 5 : 1), 15));
    return say(`progress of the ${h.length > 1 ? h.length + " " : ""}${asks.small ? "smallest" : "largest"} ${h.length > 1 ? labelText() : labelText("project")} by finance recommendation`, tableOf(["Project", "Done", "Planned", "Stage"], h.map(b => [b.name, b.pct_complete == null ? "—" : `${b.pct_complete || 0}%`, isApproved(b) ? plannedPart(b) : "—", stageOf(b)])), null, "progress", scopeNote);
  }
  if (progressLimit && !progressOn) {
    if (asks.big || asks.small || groupBy || figuresAsked || asksAny("news", "cash", "risk", "health", "who", "begin", "end", "when") || asks.where && !found.site.size) return cant("I can't answer that one.");
    const h = picked.filter(b => (progressLimit.up || isApproved(b)) && (progressLimit.up ? (b.pct_complete || 0) > (progressLimit.eq ? progressLimit.v - 0.5 : progressLimit.v) : (b.pct_complete || 0) < (progressLimit.eq ? progressLimit.v + 0.5 : progressLimit.v))).sort((b, y) => (y.pct_complete || 0) - (b.pct_complete || 0));
    return say(`${progressLimit.up ? "" : "approved "}${labelText()} ${progressLimit.up ? progressLimit.eq ? "at least" : "more than" : progressLimit.eq ? "at most" : "less than"} ${progressLimit.v}% complete`, `**${countOf(h.length)}**.` + (h.length ? `

${tableOf(["Project", "Done", "Planned", "Stage"], h.map(b => [b.name, b.pct_complete == null ? "—" : `${b.pct_complete || 0}%`, b.workflow_stage === "closed" ? "100%" : plannedPart(b), stageOf(b)]))}` : ""), countOf(h.length), "progress", scopeNote);
  }
  if (asks.prog && !asks.share && !conditions.length && !figuresAsked && !groupBy) {
    const h = (tags.length ? picked : picked.filter(b => b.workflow_stage === "approved")).slice().sort((b, y) => ((y.pct_complete || 0) - (b.pct_complete || 0)) * (asks.small ? -1 : 1));
    if (asks.money) return cant("I can't answer that one.");
    return say(`progress of ${the}${tags.length ? labelText() : "approved projects"}`, h.length ? tableOf(["Project", "Done", "Planned", "Finish"], h.map(b => [b.name, b.pct_complete == null ? "—" : `${b.pct_complete || 0}%`, isApproved(b) ? plannedPart(b) : "—", dayText(b.end_date)])) : projectTable(h), countOf(h.length), "progress", scopeNote);
  }
  const leadLine = (h, b, y) => {
    const v = Math.max(...h.map(w => w[1])),
      x = h.filter(w => w[1] === v);
    return h.length ? `**${listOf(x.map(w => w[0]))}** ${x.length > 1 ? "have" : "has"} the ${b} (${y === 1 ? v : money(v)}${x.length > 1 ? " each" : ""}).
` : "";
  };
  const byMoney = !!(asks.money || asks.big && !/ most projects /.test(asked) && !asks.count),
    asksTopProjects = / (top|largest|biggest|smallest|cheapest|costliest|highest|lowest|expensive|large|big|small)(?: \d+| (?!priorit)[a-z]+)? projects? /.test(asked),
    rankBy = asks.req ? "req" : asks.paid ? "paid" : asks.rel ? "rel" : asks.appr && asks.money ? "appr" : byMoney ? "rec" : "n",
    asksMost = !!asks.big || / most /.test(asked),
    rankWords = {
      n: "most projects",
      rec: "largest budget",
      rel: "most released",
      req: "highest requested amount",
      appr: "largest approved budget",
      paid: "most paid"
    }[rankBy],
    exactly = (m => m ? NUMBERS[m[1]] || +m[1] : 0)(/ (?:only|just|exactly) (one|two|three|four|five|six|seven|eight|nine|ten|\d{1,2}) /.exec(asked)),
    groupAnswer = (h, b) => {
      const y = groups(h).filter(v10 => !exactly || v10[1].length === exactly).filter(v10 => h !== "site" || v10[0] !== "—").sort((v10, x) => FIGURES[rankBy][1](x[1]) - FIGURES[rankBy][1](v10[1]) || FIGURES.rec[1](x[1]) - FIGURES.rec[1](v10[1])),
        v = rankBy === "req" ? ["n", "req", "rec"] : rankBy === "appr" ? ["n", "appr", "rel"] : rankBy === "paid" ? ["n", "rel", "paid"] : h === "site" || rankBy === "rel" ? ["n", "rec", "rel"] : ["n", "rec"];
      return {
        y,
        t: `${!y.length ? "" : asksMost ? leadLine(y.map(x => [x[0], FIGURES[rankBy][1](x[1])]), rankWords, rankBy === "n" ? 1 : 2) : `**${y.length} ${y.length === 1 ? b.replace(/s$/, "") : b}** with ${exactly ? `only ${exactly} of the ` : ""}${tags.length || asks.inv ? labelText() : "projects"}.
`}${y.length ? groupTable(y, v, h === "site" ? inVisitorWords("Campus") : "Project manager") : "_None._"}${h === "site" && picked.some(x => !x.campus) ? `

${picked.every(x => !x.campus) ? `No ${inVisitorWords("campus")} is recorded for these projects.` : `${countOf(picked.filter(x => !x.campus).length)} without a ${inVisitorWords("campus")}.`}` : ""}`
      };
    };
  if (groupLimits.length) {
    if (isManager && groupBy === "person") return say("project managers", "You see the projects assigned to you; the PMO keeps the list of all project managers.", null, "project managers", void 0, false);
    if (asksTopProjects || named || span || asks.left || asks.unpaid || asksAny("small", "big", "prog", "begin", "end", "when", "long", "cash", "share", "news", "risk", "health", "care")) return cant("I can't answer that one.");
    const f02 = h => h.f || (asks.paid ? "paid" : asks.rel ? "rel" : asks.req ? "req" : approvedIsLimit ? "appr" : "rec"),
      k = [...new Set(groupLimits.map(f02))],
      y = groups(groupBy).filter(([, x]) => groupLimits.every(h => withinLimit(h, FIGURES[f02(h)][1](x)))).sort((v, x) => FIGURES[k[0]][1](x[1]) - FIGURES[k[0]][1](v[1])),
      b = groupBy === "site" ? [inVisitorWords("campus"), inVisitorWords("campuses")] : ["project manager", "project managers"];
    return say(`${b[1]} with ${groupLimits.map(h => `${limitText(h)} ${{
      rec: "finance-recommended",
      rel: "released",
      req: "requested",
      paid: "paid",
      appr: "approved"
    }[f02(h)]}`).join(" and ")}${tags.length ? ", " + labelText() : ""}`, (y.length ? `**${y.length} ${b[y.length === 1 ? 0 : 1]}**.` : `No ${b[0]} has ${groupLimits.map(h => `${limitText(h)} ${{ rec: "recommended by finance", rel: "released", req: "requested", paid: "paid", appr: "approved" }[f02(h)]}`).join(" and ")}.`) + (y.length ? `
${groupTable(y, ["n", "rec", ...k.filter(h => h !== "rec")], groupBy === "site" ? inVisitorWords("Campus") : "Project manager")}` : ""), `${y.length} ${b[y.length === 1 ? 0 : 1]}`, groupBy === "site" ? "sites" : "project managers", scopeNote);
  }
  if (groupBy === "person" && !asksTopProjects && !named && (conditions.length || stages.length || asks.prio || limited || tags.length || figuresAsked)) {
    if (isManager) return say("project managers", "You see the projects assigned to you; the PMO keeps the list of all project managers.", null, "project managers", void 0, false);
    if (asks.left || asks.unpaid || asksAny("small", "prog", "begin", "end", "when", "long", "cash", "share")) return cant("I can't answer that one.");
    const h = groupAnswer("person", groups("person").length === 1 ? "project manager" : "project managers");
    return say(`${labelText()} by project manager${asksMost ? ", " + rankWords + " first" : ""}`, h.t, asksMost ? null : `${h.y.length} manager${h.y.length === 1 ? "" : "s"}`, "project managers", scopeNote);
  }
  if (asks.who && !asksTopProjects && !asks.noman && !found.man.size && !conditions.length && !stages.length && !figuresAsked && !asks.inv) {
    if (named || found.site.size || context) return say(`project manager${picked.length === 1 ? "" : "s"} of ${the}${labelText()}`, picked.length ? tableOf(["Project", "Project manager"], picked.map(h10 => [h10.name, managersOf(h10) || "none"])) : projectTable(picked), null, "project managers");
    if (asks.small || asks.prio || limited || asks.prog || asks.stage) return cant("I can't answer that one.");
    if (isManager) return say("project managers", "You see the projects assigned to you; the PMO keeps the list of all project managers.", null, "project managers");
    const h = groupAnswer("person", "project managers");
    return say(`project managers and their projects${asksMost ? `, ${rankWords} first` : ""}`, h.t, asksMost ? null : `${h.y.length} managers`, "project managers");
  }
  if (asks.who && !asks.noman && !found.man.size && !asks.big && !asks.small) return cant("I can't answer that one.");
  if (groupBy === "site" && !asksTopProjects && !named && !asks.small && !asks.prog && !asks.stage) {
    if (asks.left || asks.unpaid || asksAny("begin", "end", "when", "long", "cash", "share", "who", "news")) return cant("I can't answer that one.");
    const h = groupAnswer("site", groups("site").length === 1 ? inVisitorWords("campus") : inVisitorWords("campuses"));
    return say(tags.length ? `${labelText()} by ${inVisitorWords("campus")}${asksMost ? ", " + rankWords + " first" : ""}` : `${inVisitorWords("Campuses").toLowerCase()} and their projects${asksMost ? `, ${rankWords} first` : ""}`, h.t, asksMost ? null : `${h.y.length} ${h.y.length === 1 ? inVisitorWords("campus") : inVisitorWords("campuses")}`, "sites", scopeNote);
  }
  if (asks.where && asks.where !== true && !found.site.size) return cant("I can't answer that one.");
  if (/ (cpi|spi) /.test(asked) && (asks.small || asks.big || / projects? /.test(asked) || tags.length) && !asks.inv && !conditions.length) {
    const k = / spi /.test(asked) ? "spi" : "cpi",
      h = picked.filter(b10 => b10.workflow_stage === "approved" && metricsOf(b10)[k] != null).sort((b10, y) => (metricsOf(b10)[k] - metricsOf(y)[k]) * (asks.big ? -1 : 1)),
      b = howMany || / project /.test(asked) && (asks.small || asks.big) && 1 || 8;
    return say(`${tags.length ? labelText() : "projects"} by ${k.toUpperCase()}, ${asks.big ? "highest" : "lowest"} first`, h.length ? tableOf(["Project", "CPI (cost)", "SPI (schedule)"], h.slice(0, b).map(y => [y.name, String(metricsOf(y).cpi ?? "—"), String(metricsOf(y).spi ?? "—")])) + "\n\n1 is on plan, below 1 is behind it." : "There are no performance figures yet.", null, "performance", scopeNote);
  }
  if ((asks.health || (asks.time || asks.late) && / (we|portfolio|programme|program|everything|things) /.test(asked) && !/ projects? /.test(asked)) && !tags.filter(b => !conditions.some(y => y[1] === b)).length && !asks.inv) {
    const h = visibleRows("portfolio_dashboard", tables.portfolio_dashboard || [], tables, me)[0] || {};
    return say("health of the portfolio", h.portfolio_cpi == null && h.portfolio_spi == null ? "There is no progress to measure yet." : `Cost performance (CPI) **${h.portfolio_cpi ?? "—"}**, schedule performance (SPI) **${h.portfolio_spi ?? "—"}**; 1 is on plan, below 1 is behind it. Of ${h.approved_count} approved projects ${h.on_time_count} are on schedule, ${h.delayed_count} behind their plan and ${h.over_budget_count} over budget.`, null, "health");
  }
  if (asks.health || asks.prog || asks.share) return cant("I can't answer that one.");
  if (asks.redn) {
    if (asksAny("rel", "paid", "unpaid", "left", "small", "big", "who", "when", "req", "count")) return cant("I can't answer that one.");
    const h = total(picked, "su_requested_amount"),
      b = total(picked, "df_recommended_amount");
    return say(`requested less recommended by finance${tags.length || asks.inv ? ", " + labelText() : ""}`, `Finance recommended **${money(h - b)}** less than requested: ${money(h)} requested, ${money(b)} recommended, on ${countOf(picked.length)}.`, money(h - b), "requested and recommended", scopeNote);
  }
  if (asks.req) {
    if (asksAny("rel", "paid", "unpaid", "left", "small", "who", "when") || asks.where && !found.site.size) return cant("I can't answer that one.");
    const h = total(picked, "su_requested_amount"),
      b = total(picked, "df_recommended_amount"),
      y = [...picked].sort((v, x) => x.su_requested_amount - v.su_requested_amount);
    if ((asks.big || / most /.test(asked)) && !/ how much /.test(asked) && y.length) return say(`projects by requested amount${tags.length || asks.inv ? ", " + labelText() : ""}`, `**${y[0].name}** has the highest request (${money(y[0].su_requested_amount)}).
${tableOf(["Project", "Requested", "Finance recommended"], y.slice(0, howMany || 5).map(v => [v.name, money(v.su_requested_amount), money(v.df_recommended_amount)]))}`, null, "amount requested", scopeNote);
    return say(`amount requested${tags.length || asks.inv ? " on " + labelText() : ""}`, `**${money(h)}** requested on ${countOf(picked.length)}; finance recommended ${money(b)}${h > b ? `, ${money(h - b)} less` : ""}.`, money(h), "amount requested", scopeNote);
  }
  if (asks.unpaid && asks.rel) {
    if (asksAny("big", "small", "count", "who", "where", "when", "left") || / (most|which|least) /.test(asked)) return cant("I can't answer that one.");
    const h = total(picked, "amount_released"),
      b = total(picked, "payments_made");
    return say(`released but not paid yet${tags.length || asks.inv ? " on " + labelText() : ""}`, `**${money(h - b)}** is released but not paid yet: ${money(h)} released, ${money(b)} paid.`, money(h - b), "budget released", scopeNote, false);
  }
  if (asks.unpaid) {
    if (asksAny("big", "small", "count", "who", "paid") || asks.where && !found.site.size || / (most|which|least) /.test(asked)) return cant("I can't answer that one.");
    const h = picked.filter(isApproved),
      b = total(h, "bac"),
      y = total(h, "payments_made"),
      v = total(h, "amount_released");
    return say(`approved budget not paid out yet${tags.length || asks.inv ? " on " + labelText() : ""}`, `**${money(b - y)}** of the approved ${money(b)} is not paid out yet: ${money(y)} has been paid, and ${money(v - y)} is released but not paid.`, money(b - y), "left to spend", scopeNote);
  }
  if (asks.prioq && !asks.prio) {
    if (asksAny("big", "small", "who", "rel", "paid", "left", "when") || howMany || asks.where && !found.site.size) return cant("I can't answer that one.");
    return say(`projects by priority${tags.length || asks.inv ? ", " + labelText() : ""}`, tableOf(["Priority", "Projects", "Finance recommended"], [["top_priority", "1st"], ["second_priority", "2nd"], ["third_priority", "3rd"]].map(([h, b]) => [b, picked.filter(y => y.priority === h)]).filter(h => h[1].length).map(([h, b]) => [h, String(b.length), money(total(b, "df_recommended_amount"))])), null, "projects by priority", scopeNote);
  }
  if (asks.ac) {
    if (asksAny("small", "count", "rel", "paid", "req", "left", "unpaid", "rec") || limits.length || / (?:which|least|lowest) /.test(asked) && !asks.big && !/ (?:most|highest) /.test(asked)) return cant("I can't answer that one.");
    const h = picked.filter(v => +v.actual_cost > 0).sort((v, x) => x.actual_cost - v.actual_cost),
      b = money(sumOf(h, v => v.actual_cost));
    return say(`actual cost${tags.length || asks.inv ? " on " + labelText() : ""}`, (asks.big || / (?:most|highest) /.test(asked)) && h.length ? `**${h[0].name}** has the highest actual cost so far (${money(h[0].actual_cost)}).

${tableOf(["Project", "Actual cost"], h.slice(0, howMany || 5).map(v => [v.name, money(v.actual_cost)]))}` : h.length ? `**${b}** actual cost so far, entered on ${countOf(h.length)}.

${tableOf(["Project", "Actual cost"], h.slice(0, howMany || 5).map(v => [v.name, money(v.actual_cost)]))}${h.length > (howMany || 5) ? `

These are the ${howMany || 5} largest.` : ""}` : "No actual cost has been entered for these projects yet.", asks.big || / (?:most|highest) /.test(asked) || !h.length ? null : b, "actual cost", scopeNote);
  }
  if (asks.paid && (asks.big || / most /.test(asked)) && !/ how much | least /.test(asked) && !asksAny("small", "count")) {
    const h = [...picked].filter(v => v.payments_made > 0).sort((v, x) => x.payments_made - v.payments_made);
    if (h.length) return say(`projects by amount paid${tags.length || asks.inv ? ", " + labelText() : ""}`, `**${h[0].name}** has the most paid (${money(h[0].payments_made)}).

${tableOf(["Project", "Paid", "Released"], h.slice(0, howMany || 5).map(v => [v.name, money(v.payments_made), money(v.amount_released)]))}`, null, "payments made", scopeNote);
  }
  if (asks.paid) {
    if (asksAny("big", "small", "count") || / (most|which|least) /.test(asked)) return cant("I can't answer that one.");
    const h = sumOf(picked, v => v.payments_made),
      b = picked.filter(v => +v.actual_cost > 0);
    if (!h && b.length && / (?:spent|spend|spending|costs?) /.test(asked)) return say(`money spent (actual cost)${tags.length || asks.inv ? " on " + labelText() : ""}`, `**${money(sumOf(b, v => v.actual_cost))}** spent so far on ${countOf(b.length)}. No payments are recorded.

${tableOf(["Project", "Spent"], [...b].sort((v, x) => x.actual_cost - v.actual_cost).slice(0, 5).map(v => [v.name, money(v.actual_cost)]))}${b.length > 5 ? "\n\nThese are the 5 largest." : ""}`, money(sumOf(b, v => v.actual_cost)), "payments made", scopeNote);
    return say(`payments made${tags.length || asks.inv ? " on " + labelText() : ""}`, `**${money(h)}** paid out of **${money(sumOf(picked, v => v.amount_released))}** released.`, money(h), "payments made", scopeNote);
  }
  if (asks.rel && !asks.left) {
    if (asks.small) return cant("I can't answer that one.");
    const h = sumOf(picked, v => v.amount_released),
      b = sumOf(picked.filter(isApproved), v => v.bac),
      y = [...picked].filter(v => v.amount_released > 0).sort((v, x) => x.amount_released - v.amount_released);
    if (y.length && (asks.big || / most /.test(asked)) && !/ how much /.test(asked)) return say(`projects by released budget${tags.length || asks.inv ? ", " + labelText() : ""}`, `**${y[0].name}** has the most released (${money(y[0].amount_released)}).

${tableOf(["Project", "Released"], y.slice(0, howMany || 5).map(v => [v.name, money(v.amount_released)]))}`, null, "budget released", scopeNote);
    return say(`budget released${tags.length || asks.inv ? " on " + labelText() : ""}`, `**${money(h)}** released on ${countOf(y.length)}, against **${money(b)}** approved${b > 0 && (asks.share || /percent/.test(asked)) ? ` (${Math.round(h / b * 100)}%)` : ""}.` + (y.length ? `
${tableOf(["Project", "Released"], y.slice(0, howMany || 5).map(v => [v.name, money(v.amount_released)]))}` + (y.length > (howMany || 5) ? `
These are the ${howMany || 5} largest.` : "") : ""), money(h), "budget released", scopeNote);
  }
  if (asks.left) {
    if (asksAny("big", "small", "count") || / (most|which|least) /.test(asked)) return cant("I can't answer that one.");
    const h = sumOf(picked, v => v.df_recommended_amount || (isApproved(v) ? v.bac : 0)),
      b = sumOf(picked, v => v.amount_released),
      y = picked.filter(isApproved),
      ap2 = !!asks.appr || picked.length > 0 && y.length === picked.length,
      w = Math.max(0, sumOf(y, v => v.bac - v.amount_released));
    if (ap2) return say(`approved budget not released yet${tags.length || asks.inv ? " on " + labelText() : ""}`, `**${money(w)}** of the approved ${money(sumOf(y, v => v.bac))} is not released yet.${y.length < picked.length ? ` With the projects that are not approved yet, ${money(Math.max(0, h - b))} of the ${money(h)} finance-recommended is still to be released.` : ""}`, money(w), "still to be released", scopeNote);
    return say(`budget still to be released${tags.length || asks.inv ? " on " + labelText() : ""}`, `**${money(Math.max(0, h - b))}** of the ${money(h)} finance-recommended is not released yet. Of the approved ${money(sumOf(y, v => v.bac))}, ${money(Math.max(0, sumOf(y, v => v.bac - v.amount_released)))} is still to be released.`, money(Math.max(0, h - b)), "still to be released", scopeNote);
  }
  if ((asks.big || asks.small) && !picked.length) return replay ? remember({
    st: stages.length > 0,
    size: true
  }) : say(labelText(), "**0 projects**.", "0 projects", `${asks.small ? "smallest" : "largest"} projects`, scopeNote);
  if (asks.big || asks.small) {
    const one1 = (h10, b10) => h10 === 1 ? b10.replace(/\bthat have\b/g, "that has").replace(/\btheir\b/g, "its") : b10,
      h = Math.min(nth || howMany || (/ (?:projects|ones|investments|top|major|main|(?:which|what|who|these|those|and) are) /.test(asked.replace(/ of (?:the|all|all the|our) (?:projects|investments|ones) /, " ").replace(/ top (?=(?:[a-z]+ )?(?:project|one|investment) )/, " ")) ? 5 : 1), 15),
      b = [...picked].sort((y, v) => (v.df_recommended_amount - y.df_recommended_amount) * (asks.small ? -1 : 1)).slice(nth ? nth - 1 : 0, h);
    if (replay) return {
      ...remember({
        st: stages.length > 0,
        size: true
      }),
      P: b,
      tag: [`among the ${b.length === 1 ? "" : b.length + " "}${asks.small ? "smallest" : "largest"}${tags.filter(Boolean).map(y => " " + y).join("")}`]
    };
    return say(found.full.length > 1 ? `${labelText()} by finance recommendation, ${asks.small ? "smallest" : "largest"} first` : one1(b.length, `the ${nth ? ["second ", "third "][nth - 2] : ""}${b.length === 1 ? "" : b.length + " "}${asks.small ? "smallest" : "largest"} ${labelText(b.length === 1 ? asks.inv ? "investment project" : "project" : "")} by finance recommendation`.replace(/ by finance recommendation(?=.* by finance recommendation)/, "")), asks.who ? tableOf(["Project", "Project manager", "Finance recommended"], b.map(y => [y.name, managersOf(y) || "none", money(y.df_recommended_amount)])) : projectTable(b), money(sumOf(b, y => y.df_recommended_amount)), `${asks.small ? "smallest" : "largest"} projects`, scopeNote);
  }
  if (howMany && !named) return cant("I can't answer that one.");
  if (replay) return remember({
    loose: true
  });
  if (asksApprovedSum) {
    const h = picked.filter(isApproved);
    return say(`approved budget${tags.length ? " of " + labelText() : ""}`, `**${money(sumOf(h, b => b.bac))}** approved on ${countOf(h.length)}, of ${money(sumOf(picked, b => b.df_recommended_amount))} finance-recommended.`, money(sumOf(h, b => b.bac)), "approved budget", scopeNote);
  }
  if (asks.stage && !tags.length || / where /.test(asked) && asks.stage) {
    const h = Object.keys(STAGE).map(v => [STAGE[v], picked.filter(x => x.workflow_stage === v)]).filter(([, v]) => v.length),
      b = sumOf(picked, v => v.df_recommended_amount),
      y = picked.filter(isApproved);
    return say(`where the ${asks.inv ? "investments" : "portfolio"} stand${asks.inv ? "" : "s"}${tags.length ? ", " + labelText() : ""}`, `**${countOf(picked.length)}**, ${money(b)} finance-recommended; ${y.length} approved (${money(sumOf(y, v => v.bac))}), ${money(sumOf(picked, v => v.amount_released))} released.
` + (isManager && picked.length < 16 && !asks.inv ? tableOf(["Project", "Stage"], picked.map(v => [v.name, stageOf(v)])) : tableOf(["Stage", "Projects", "Finance recommended"], h.map(([v, x]) => [v, String(x.length), money(sumOf(x, w => w.df_recommended_amount))]))), countOf(picked.length), "where the portfolio stands", scopeNote);
  }
  if (asks.got && picked.length && !asks.money) {
    const h = /payment/.test(asks.got[0]),
      y = h ? "payments_made" : "amount_released";
    return say(labelText(), `**${countOf(picked.length)}**, ${money(sumOf(picked, b => b[y]))} ${h ? "paid" : "released"}.

${tableOf(["Project", inVisitorWords("Campus"), "Stage", h ? "Paid" : "Released"], [...picked].sort((b, v) => v[y] - b[y]).map(b => [b.name, b.campus || "—", stageOf(b), money(b[y])]))}`, countOf(picked.length), "list", scopeNote);
  }
  if (tags.length || found.full.length > 1 || asks.inv) {
    const h = labelText(),
      b = sumOf(picked, y => y.df_recommended_amount),
      only = conditions.length === 1 && !asks.scope && tags.length === 1 && (asks.noman || asks.nochart);
    return say(asks.nochart && only ? "approved " + h : h, only || !picked.length ? projectTable(picked) : `**${countOf(picked.length)}**, ${money(b)} finance-recommended, ${money(sumOf(picked, y => y.amount_released))} released.
${projectTable(picked)}`, asks.money && !asks.count && picked.length ? money(b) : countOf(picked.length), asks.inv ? "investment projects" : "projects", scopeNote);
  }
  if (/ (all|list|show|every) /.test(asked) && / projects /.test(asked) && !asks.money && !asks.count && !asks.rec) return say("all projects", `**${countOf(picked.length)}**, ${money(sumOf(picked, b => b.df_recommended_amount))} finance-recommended, ${money(sumOf(picked, b => b.amount_released))} released.

${projectTable(picked)}`, countOf(picked.length), "projects");
  if (asks.money || asks.count || asks.rec || thisYear || / (total|totals|overall|capex|portfolio|projects) /.test(asked) && !/ (which|who|when|where) /.test(asked)) {
    const h = sumOf(capex, b => b.df_recommended_amount);
    return say("portfolio totals", `**${countOf(capex.length)}**, ${money(h)} finance-recommended, ${money(sumOf(capex.filter(isApproved), b => b.bac))} approved, ${money(sumOf(capex, b => b.amount_released))} released.`, asks.count && !asks.money ? countOf(capex.length) : money(h), "portfolio totals");
  }
  return cant(leftOver.length || / (which|who|when|where|what) /.test(asked) ? "I can't answer that one." : "");
}