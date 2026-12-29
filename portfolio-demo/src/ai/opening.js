// First sentences for the register engine's answers. The engine (engine.js) counts and writes the tables; its openings are the
// short ones of the first demo. Here they become full sentences that say what was counted, so a misreading is seen at once.
import { upperFirst } from "./say.js";

const SCOPE = /, (?:the whole capital portfolio|your assigned projects|outside the capital portfolio|the Past Projects page)/g;
const rowsOf = (body) => body.split("\n").filter((l) => /^\|/.test(l)).slice(2);
const cells = (row) => row.split("|").slice(1, -1).map((x) => x.trim());
/** "projects at Hillview" for one of them: "project at Hillview". */
const single = (what) => what.replace(/^((?:open |investment |closed |approved |past )?(?:project manager|project|site|risk|payment|update|change))s\b/, "$1");
/** "at Hillview with no manager" of "projects at Hillview with no manager". */
const tail = (what) => what.replace(/^(?:the \d+ (?:largest|smallest) )?(?:open |investment |closed |approved )?(?:projects|sites|risks|payments)(?: that)?\b,?\s*/, "");
const STAGES = "Proposal not submitted|Proposal submitted|Finance review|Executive review|Management review|Approved|Closed";
/** "are at Hillview" / "have no manager": the rest of a reading as a statement. */
const says = (rest, n) => {
  const be = n === 1 ? "is" : "are", have = n === 1 ? "has" : "have";
  return (n === 1 ? rest.replace(/\btheir\b/g, "its") : rest).replace(/^at Approved\b/, "approved").replace(/^at Closed\b/, "closed").replace(new RegExp(`^at (?:${STAGES})\\b`), (x) => `at ${x.slice(3).toLowerCase()}`).replace(/^(.+?),? at Approved\b/, "$1 and approved")
    .replace(/^with released budget\b/, "with a released budget").replace(/^with (?=(?:payments|a|an|no|more|less|at least|at most|between|over|under)\b)/, `${have} `).replace(/^(?!has |have |are |is |start|finish)/, `${be} `).replace(new RegExp(`^${be} (?:are|is) `), `${be} `);
};

/** The engine's answer as the panel shows it. `what` = how it was read, without the scope. `places` = names of sites and people. */
export function polish(r, places = []) {
  // "at Eastgate past their planned finish": the place belongs to the projects, the rest is what is said about them.
  const place = (t) => { for (const x of places) for (const by of [`at ${x}`, `managed by ${x}`]) if (t.startsWith(by + " ") && !/^ (?:and|by)\b/.test(t.slice(by.length))) return [` ${by}`, t.slice(by.length + 1)]; return ["", t]; };
  const claim = (n, word, t) => { const [at, rest] = place(t); return `**${n} ${word}**${at} ${says(rest, Number(n))}`; };
  let b = String(r.body || r.answer || "").replace(/^\*Read as:[^\n]*\*\s*/, "").trim(), what = String(r.read || "").replace(SCOPE, "").trim();
  const list = rowsOf(b), n = list.length, k = r.kind || "";
  b = b.replace(/finance-recommended/g, "recommended by finance").replace(/Finance recommended \|/g, "Recommended |");
  // Nothing found
  if (/^_None\._$/.test(b)) return `There is no ${single(what) || "project like that"}.`;
  // Only a table or a list: say what it is.
  if (/^[|\-]/.test(b)) {
    const one = n === 1 ? cells(list[0]) : null, rank = /^the (\d+ )?(?:(\w+) )?(largest|smallest|cheapest)? ?projects?/.test(what);
    let lead;
    if (/^(largest|smallest) projects$/.test(k)) lead = one ? `**${one[0]}** is ${what.replace(/ by finance recommendation/, "")}: ${one[3] || ""} recommended by finance, ${one[2] ? `${one[2].toLowerCase()} ` : ""}at ${one[1]}.` : `These are ${what}:`;
    else if (k === "compare") lead = `**${what.replace(/ side by side$/, "")}** side by side:`;
    else if (k === "open risks") lead = `**${n} ${n === 1 ? "risk" : "risks"}** ${n === 1 ? "is" : "are"} open ${what.replace(/^(?:\w+ )?open risks ?/, "")}:`.replace(/ :$/, ":");
    else if (/^projects that need/.test(k)) lead = `**${n} ${n === 1 ? "project needs" : "projects need"} attention:**`;
    else if (k === "changes of stage") lead = "The latest changes of stage:";
    else if (k === "updates") lead = `The latest posts ${what.replace(/^updates ?/, "")}:`;
    else if (k === "projects by priority") lead = "The projects by priority:";
    else if (k === "progress") lead = `The progress ${what.replace(/^progress /, "").replace(/ at Approved\b/, " that are approved")}:`;
    else if (/^projects /.test(what) && !rank && !/, (?:lowest|highest|most|largest)/.test(what)) lead = `${claim(n, n === 1 ? "project" : "projects", tail(what))}:`;
    else lead = `${upperFirst(what)}:`;
    // One row with a rank says it all in the sentence.
    return one && /^(largest|smallest) projects$/.test(k) ? lead : `${lead}\n\n${b}`;
  }
  // "**5 projects**, USD 209.0K recommended by finance, USD 12.5K released."
  b = b.replace(/^\*\*(\d+) (projects?|sites?)\*\*(,|\.)( [^\n]*)?/, (all, c, word, mark, rest = "") => {
    const t = tail(what);
    if (k === "portfolio totals" || k === "where the portfolio stands") return all;
    if (!t) return all;
    const s = claim(c, word, t);
    if (mark === ".") return `${s}${/\n/.test(b) ? ":" : "."}${rest ? rest.replace(/^ /, " ") : ""}`;
    return /^ USD|^ [A-Z]{3}/.test(rest) && k === "list" ? `${s}, together ${rest.trim().replace(/ (released|paid|approved|requested|recommended by finance)(?=\.)/, "")}` : `${s}: ${rest.trim()}`;
  });
  b = b.replace(/^\*\*(\d+) (sites?|project managers?)\*\* with projects\b/, (_, c, word) => `**${c} ${word}** ${c === "1" ? "has" : "have"} projects`).replace(/^(\*\*\d+ (?:sites?|project managers?)\*\* ha(?:s|ve) projects(?: [^.\n]*)?)\.\n/, "$1:\n");
  b = b.replace(/^(\d+) open risks?: (\d+) (critical|high|medium|low)\.(?=\n|$)/, (_, a, c, level) => `**${c} ${level} ${c === "1" ? "risk is" : "risks are"} open:**`)
    .replace(/^(\d+ open risks?):/, "**$1:**")
    .replace(/^(\*\*[^*]+\*\*) released (on|of)\b/, "$1 has been released $2").replace(/^(\*\*[^*]+\*\*) paid (out|on|in)\b/, "$1 has been paid $2").replace(/^(\*\*[^*]+\*\*) planned (on|in)\b/, "$1 is planned $2")
    .replace(/^(\*\*[^*]+\*\*) approved on\b/, "$1 is approved on").replace(/^(\*\*[^*]+\*\*) requested on\b/, "$1 was requested on").replace(/^(\*\*[^*]+\*\*) actual cost\b/, "$1 of actual cost")
    .replace(/^\*\*(\d+)\*\* (updates|changes)/, "**$1 $2**");
  // About one project that the sentence does not name: "**Clinical Skills Lab Upgrade:** planned from …".
  const about = / (?:on|of|for) ([A-Z][^“”]+)$/.exec(what)?.[1];
  if (about && r.ids?.length === 1 && !b.split("\n")[0].includes(about)) b = `**${about}:** ${b.replace(/^([A-Z])(?=[a-z]+ )/, (c) => c.toLowerCase())}`;
  // A table straight under a sentence: a line between them.
  return b.replace(/([^\n|])\n(\|)/g, "$1\n\n$2").replace(/(\|)\n([^|\n])/g, "$1\n\n$2").replace(/([^\n-])\n(- )/, (m, a, c) => (/\n- [^\n]*$/.test(b.slice(0, b.indexOf(m) + 1)) ? m : `${a}\n\n${c}`));
}
