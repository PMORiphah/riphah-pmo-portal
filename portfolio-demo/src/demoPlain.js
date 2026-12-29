// Portfolio demo: the first office's short forms in plain words. There everybody says "DF recommended" (what the Director Finance has
// recommended), "PDD" (a project's proposal), "PCD" (its closing papers) and "PR" (a purchase request); a visitor cannot know that.
// demoWords.js swaps them together with the visitor's own words, so they are plain on the page, in the pictures, spreadsheets, e-mails
// and copied text alike; the assistant, the tour and the presentations speak plainly from the start. /?terms=short shows the short forms.
const STEP = { DF: "finance", ED: "executive", MT: "management" };
const up = (s) => s.charAt(0).toUpperCase() + s.slice(1);
// The beginning of a label or of a part of one ("· DF recommended 4.5M") takes a capital; inside a sentence there is none.
const begins = (all, at) => /(?:^|[.!?·:→|•–—>“"(\n]\s*)$/.test(all.slice(0, at));
const say = (w) => (m, ...a) => { const s = typeof w === "function" ? w(m, ...a) : w; return begins(a.at(-1), a.at(-2)) ? up(s) : s; };
/** "a PDD" → "a proposal", "PDDs" → "proposals"; an article keeps its own case. */
const noun = (one, many = one + "s") => (m, a, s, at, all) => { const w = s ? many : one; return a ? (/^[aeiou]/.test(w) ? a[0] + "n " : a[0] + " ") + w : begins(all, at) ? up(w) : w; };

export const PLAIN = [
  // the way of a project: its stages
  [/\bDF ?(?:→|\/|,|·) ?ED ?(?:→|\/|,|·|,? and) ?MT(?: reviews?)?\b/g, say("finance, executive and management review")],
  [/\bPDD(s?)-to-approval\b/g, "proposal-to-approval"], [/\bAwaiting PDDs? submission\b/g, "Awaiting proposals"],
  [/\bPDD(s?) Not Submitted\b/g, "Proposal$1 not submitted"], [/\bPDD(s?) Submitted\b/g, "Proposal$1 submitted"],
  [/\b(DF|ED|MT) Review\b/g, (m, a) => `${up(STEP[a])} review`], [/\b(DF|ED|MT) (reviews?)\b/g, say((m, a, r) => `${STEP[a]} ${r}`)],
  // requested, recommended
  [/\bSU to DF variance\b/g, "requested less recommended"], [/\bProject SU amounts are\b/g, "The amounts requested on the projects are"],
  [/\bSU (?=proposals?\b|requests?\b)/g, ""], [/\bSU [Rr]equested\b/g, say("requested")], [/\bSU head\b/g, say("department head")], [/\bof(\s)SU\b/g, "of$1requested"],
  [/\bWithin DF Recommended\b/g, "Within the recommended budget"], [/\b([Tt])he DF Recommended (?=for\b|is\b)/g, "$1he recommended budget "], [/\bDF Recommended basis\b/g, "recommended budget"],
  [/\bDF Rec\.? [Pp]rojects\b/g, "recommended projects"], [/\b([Ww])hat DF recommended\b/g, "$1hat Finance recommended"], [/\bDF recommended (?=[^.·]{1,30} for \d+ projects?\b)/g, "Finance recommended "],
  [/\bthat DF did not recommend\b/g, "that Finance did not recommend"], [/\bDF [Rr]ec(?:ommended|\b\.?)/g, say("recommended")], [/\bDF recommendation(s?)\b/g, say((m, s) => "finance recommendation" + s)],
  [/\bof DF approved\b/g, "of that approved"], [/\bof(\s)DF\b/g, "of$1recommended"], [/\bDF not yet approved\b/g, say("recommended, not yet approved")], [/\bby(\s)DF\b/g, "by$1Finance"],
  [/\bvs\.? DF\b/g, "against recommended"], [/\bDF total\b/g, say("recommended total")], [/\bDF (?=(?:USD|GBP|AED|PKR|Rs|\d))/g, say("recommended ")],
  // the papers
  [/\bPDD Status\b/g, "Proposals"], [/\b([Aa]n? )?PDD(s?)\b(?!-\d)/g, noun("proposal")],
  [/\bPCD stands for Project Closing Document — submitted when a project is completed and handed over\./g, "A project counts as handed over once its closing papers are in."],
  [/\bPCD (?:Receiving|Received) Date\b/g, "Handed over on"], [/\bPCDs? are received for\b/g, "The closing papers are in for"], [/\bPCDs? [Rr]eceived\b/g, say("handed over")], [/\b([Aa]n? )?PCD(s?)\b/g, noun("closing paper")],
  [/\bPCR \(project change request\)/gi, say("change request")], [/\b([Cc])hange [Rr]equest \(PCR\)/g, "$1hange request"], [/\bMarked PCR on\b/g, "Marked on"], [/\bnot ticked PCR\b/g, "not marked"], [/\bmarked PCR\b/g, "marked as from the change request"],
  [/\bwith “PCR” in its file name\b/g, "with “change request” in its file name"], [/\b([Aa]n? )?PCR(s?)\b(?! machines?\b)/g, noun("change request")],
  // buying
  [/\bPR released email\b/g, say("release email")], [/^(\s*)PR (added|made|released)(\s*)$/, "$1Request $2$3"], [/^(\s*)PRs(\s*\d*\s*)$/, "$1Purchases$2"], [/\bPending PR\b(?!s)/g, "Purchase pending"],
  [/\bPR history\b/g, say("purchase history")], [/\bAdd PR document \(CS\)/g, "Add vendor comparison"], [/\bAdd PR\b/g, "Add purchase"], [/\b([Pp])ending PR(s?)\b/g, "$1ending purchase$2"], [/\bPR(s?) (made|cleared|waiting|added)\b/g, say((m, s, w) => `purchase${s} ${w}`)],
  [/\b([Aa]n? )?PR(s?)\b(?!-)/g, noun("purchase request")],
  [/\bComparative Statement \(CS\)/g, "Vendor comparison"], [/\bTotal CS value\b/g, "Total order value"], [/\bAdd CS\b/g, "Add comparison"], [/\bCS (?=checked|documents?|value|total|file|read)/g, say("comparison ")], [/\b(the|a|no|\d+) CS\b/g, "$1 comparison"],
  // the plan and the finance system
  [/\bWBS\b(?! [Ee]lement)/g, say("work plan")], [/\bSAP ME2J \(purchase orders by project\)/g, "SAP purchase orders by project"], [/\bSAP ME2J\b(?! export)/g, "SAP purchase orders"], [/\bBAC \(Sanctioned\)/g, "Approved budget (BAC)"],
  // what is left of them inside a sentence; two letters alone are somebody's initials
  [/\bDF\b/g, (m, at, all) => (all.trim() === m ? m : "Finance")], [/\bSU\b/g, (m, at, all) => (all.trim() === m ? m : begins(all, at) ? "Department" : "department")],
];
/** Whether a text may hold a short form at all: asked first, for every text on the page. */
export const SHORT = /\b(?:DF|SU|PDDs?|PCDs?|PCRs?|PRs?|WBS|ME2J|CS)\b|\b(?:ED|MT) [Rr]eview\b|\bBAC \(S/;
/** All of them in plain words. */
export const plain = (s) => { let o = s; for (const [re, to] of PLAIN) o = o.replace(re, to); return o; };
