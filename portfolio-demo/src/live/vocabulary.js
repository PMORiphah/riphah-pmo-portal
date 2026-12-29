// A visitor's own project list: the words people use in such lists, and what they are in the portal.
// Everything here is lower case; key() brings a cell or a heading into the same form.

export const key = (v) => {
  const t = String(v ?? "").replace(/\s+/g, " ").trim().toLowerCase();
  return t === "-" || t === "–" ? "" : t;                      // a dash means "nothing" in most lists
};

const byWord = (groups) => new Map(Object.entries(groups).flatMap(([value, list]) => list.map((w) => [w, value])));

// ── stage ──
// Work is going on: the project is approved, and it has begun on its planned start.
export const UNDER_WAY = new Set(["in progress", "in-progress", "work in progress", "wip", "ongoing", "on-going", "on going", "started", "under way",
  "underway", "running", "active", "in execution", "execution", "executing", "in delivery", "delivery", "under construction", "in construction",
  "construction", "construction phase", "under implementation", "in implementation", "implementation", "on site", "on-site", "onsite", "mobilised",
  "mobilized", "commissioning", "testing", "testing and commissioning", "snagging", "fit-out", "fit out", "on track", "on schedule", "delayed",
  "behind schedule", "in ausführung", "im bau", "in bearbeitung", "in arbeit", "laufend"]);
// Nothing has begun: approved where the list holds an approved budget, else at the start of the portal's chain.
export const NOT_BEGUN = new Set(["planned", "planning", "in planning", "not started", "not yet started", "yet to start", "to be started", "upcoming",
  "future", "scheduled", "design", "in design", "feasibility", "business case", "pre-construction", "in planung", "geplant"]);

export const STAGES = byWord({
  pdd_not_submitted: ["pdd_not_submitted", "pdd not submitted", "not submitted", "not yet submitted", "no pdd", "pdd pending", "new", "idea", "concept", "draft"],
  identified: ["identified", "pdd submitted", "submitted", "proposed", "proposal", "pipeline", "requested", ...NOT_BEGUN],
  df_review: ["df_review", "df review", "finance review", "director finance", "under review", "in review", "pending approval", "awaiting approval",
    "approval pending", "for approval", "submitted for approval", "in approval"],
  ed_review: ["ed_review", "ed review", "executive review"],
  mt_review: ["mt_review", "mt review", "management review"],
  approved: ["approved", "sanctioned", "authorised", "authorized", "funded", "budget approved", "awarded", "contract awarded", "contracted",
    "tender", "tendering", "out to tender", "procurement", "in procurement", ...UNDER_WAY],
  closed: ["closed", "completed", "complete", "done", "finished", "handed over", "closed out", "delivered", "commissioned", "operational", "in use",
    "in operation", "abgeschlossen", "fertig", "fertiggestellt"],
});
/** The portal's own names for the stages: they need no explanation in the preview. */
export const OWN_STAGE_WORDS = new Set(["pdd not submitted", "pdd_not_submitted", "pdd submitted", "identified", "df review", "df_review", "ed review", "ed_review",
  "mt review", "mt_review", "approved", "closed"]);
const LATE_WORDS = new Set(["delayed", "behind schedule"]);

/** A stage as written in the list → { stage, late } or null. Numbering and remarks around it do not matter ("3. In progress (60%)"). */
export function readStage(text) {
  const t = key(text), bare = t.replace(/^(?:stage |phase )?\d{1,2} ?[-–.:)] ?/, "").replace(/ ?\([^)]*\)$/, "").replace(/[.!]$/, "");
  const word = STAGES.has(t) ? t : STAGES.has(bare) ? bare : null;
  return word === null ? null : { stage: STAGES.get(word), word, late: LATE_WORDS.has(word), underWay: UNDER_WAY.has(word), notBegun: NOT_BEGUN.has(word) };
}

// ── priority, health, yes and no ──
export const PRIORITIES = byWord({
  top_priority: ["top_priority", "top priority", "top", "1st", "1st priority", "first", "first priority", "1", "p1", "high", "highest", "very high", "critical", "urgent", "must have"],
  second_priority: ["second_priority", "second priority", "second", "2nd", "2nd priority", "2", "p2", "medium", "normal", "should have"],
  third_priority: ["third_priority", "third priority", "third", "3rd", "3rd priority", "3", "p3", "low", "lowest", "could have"],
  carry_forward: ["carry_forward", "carry forward", "carryforward", "carried forward"],
});
export const OWN_PRIORITY_WORDS = new Set(["top_priority", "second_priority", "third_priority", "carry_forward", "1st priority", "2nd priority", "3rd priority", "carry forward"]);
export const SCHEDULE_WORDS = new Map([...byWord({
  not_started: ["not_started", "not started", "not yet started"],
  on_time: ["on_time", "on time", "on track", "on schedule", "ahead", "ahead of schedule", "green"],
  delayed: ["delayed", "late", "behind", "behind schedule", "overdue", "off track", "red"],
}), ["amber", ""], ["yellow", ""], ["at risk", ""]]);           // "" = the portal works it out from dates and progress
export const BUDGET_WORDS = byWord({
  not_started: ["not_started", "not started"],
  within: ["within", "within budget", "in budget", "on budget", "under budget", "green"],
  over: ["over", "over budget", "above budget", "overspent", "red"],
});
export const YES_NO = byWord({ yes: ["yes", "y", "true", "t", "1", "x", "✓", "✔", "☑", "ja"], no: ["no", "n", "false", "f", "0", "", "✗", "✘", "☐", "nein", "n/a"] });
export const YES_NO_FIELDS = new Set(["is_carry_forward", "scope_change", "pcr", "payments_pending"]);

// ── columns ──
export const MONEY_FIELDS = ["su_requested_amount", "df_recommended_amount", "bac", "amount_released", "payments_made", "actual_cost"];
export const DATE_FIELDS = new Set(["start_date", "end_date", "actual_start_date", "actual_end_date", "budget_release_date", "pcd_received_date"]);
export const FINISH_DATES = new Set(["end_date", "actual_end_date", "pcd_received_date"]);
/** "Budget" alone can be the requested, the recommended or the approved amount: the plan decides (planImport.js). */
export const BUDGET = "budget";

// More names for the portal's columns, close ones that mean exactly the same …
const SAME = {
  end_date: ["planned finish", "planned finish date"],
  actual_end_date: ["actual finish", "actual finish date"],
  su_requested_amount: ["requested", "requested amount", "requested budget", "amount requested"],
  df_recommended_amount: ["recommended", "recommended amount", "recommended budget", "finance recommended", "finance recommended (m)"],
  bac: ["approved budget", "approved amount", "approved value", "approved sum", "amount approved", "budget approved", "sanctioned budget", "sanctioned amount"],
  amount_released: ["budget released", "funds released", "released to date"],
  actual_cost: ["actual cost", "actual cost (m)", "actual costs"],
  pcr: ["change request", "change requests"],
  pcd_received_date: ["handed over on"],
};
// … and looser ones, strongest first: when two columns could be the same field, the earlier name wins and the other falls back to its
// second field ("store name" is the project where the list has no other name for it, else the site).
const LOOSE = `
project title:name | title:name | project:name | location:campus | start:start_date | finish date:end_date | end:end_date | finish:end_date
due date:end_date | due:end_date | budget:budget | total budget:budget | project budget:budget | planned budget:budget | estimated budget:budget
budget amount:budget | capex budget:budget | estimated cost:budget | cost estimate:budget | project cost:budget | total cost:budget
project value:budget | contract value:budget | contract sum:budget | capital cost:budget | capex:budget | estimate:budget | cost:budget
value:budget | amount:budget | scheme name:name | scheme title:name | scheme:name | building works:name | works:name | job name:name | job:name
initiative:name | work package:name | activity:name | projektname:name | projekt:name | bauvorhaben:name | store name:name:campus
store:name:campus | shop:name:campus | project description:name:notes | description:name:notes | comments:notes | comment:notes | remark:notes
scope:notes | details:notes | commentary:notes | latest update:notes | bemerkung:notes | bemerkungen:notes | project ref:code
project reference:code | projektnummer:code | ref:code | reference:code | id:code | site name:campus | site/location:campus
location/site:campus | hospital:campus | school:campus | branch:campus | plant:campus | depot:campus | facility:campus | property:campus
building:campus | district:campus | town:campus | city:campus | standort:campus | country:region_name | county:region_name
province:region_name | start on site:start_date | works start:start_date | start of works:start_date | construction start:start_date
baseline start:start_date | beginn:start_date | planned completion:end_date | planned completion date:end_date | target completion:end_date
target completion date:end_date | target date:end_date | completion date:end_date | expected completion:end_date | forecast completion:end_date
forecast finish:end_date | baseline finish:end_date | baseline end:end_date | completion:end_date:pct_complete | handover:end_date | handover date:end_date
opening date:end_date | ende:end_date | completed on:actual_end_date | date completed:actual_end_date | progress %:pct_complete
progress (%):pct_complete | % progress:pct_complete | % done:pct_complete | percent done:pct_complete | % completed:pct_complete
percentage complete:pct_complete | completion %:pct_complete | completion (%):pct_complete | physical progress:pct_complete | complete:pct_complete | done:pct_complete
fertigstellung %:pct_complete | fortschritt:pct_complete | spent to date:actual_cost | spend to date:actual_cost | actual spend:actual_cost
actual spend to date:actual_cost | actual cost to date:actual_cost | cost to date:actual_cost | costs to date:actual_cost
expenditure to date:actual_cost | expenditure:actual_cost | actuals:actual_cost | spent:actual_cost | spend:actual_cost | ist-kosten:actual_cost
paid to date:actual_cost:payments_made | invoiced to date:actual_cost:payments_made | paid:payments_made | payments:payments_made
disbursed:amount_released | approved:bac:workflow_stage | sanctioned:bac:workflow_stage | project manager:manager | project lead:manager | project leader:manager | pm:manager | pm name:manager
engineer in charge:manager | responsible engineer:manager | project engineer:manager | project owner:manager | manager:manager
delivery manager:manager | responsible:manager | responsible person:manager | person responsible:manager | assigned to:manager | owner:manager
lead:manager | contact:manager | projektleiter:manager | projektleitung:manager | project status:workflow_stage | current status:workflow_stage
project stage:workflow_stage | stage/status:workflow_stage | status/stage:workflow_stage | phase:workflow_stage | department:cost_center_name
dept:cost_center_name | division:cost_center_name | business unit:cost_center_name | directorate:cost_center_name | abteilung:cost_center_name
programme:sector_name | program:sector_name | portfolio:sector_name | category:sector_name | project category:sector_name | client:segment_name
company:segment_name | entity:segment_name | rag:manual_schedule_flag | rag status:manual_schedule_flag | health:manual_schedule_flag
schedule status:manual_schedule_flag | budget status:manual_budget_flag | priority level:priority | budget year:fiscal_year | year:fiscal_year
strategic objective:strategic_priority | strategic theme:strategic_priority | kosten:budget | gesamtkosten:budget | plankosten:budget
priorität:priority | kategorie:sector_name | verantwortlich:manager | gestartet:actual_start_date | item:name | line item:name
item description:name:notes | asset:name | asset name:name | task:name
`.split(/[|\n]/).map((s) => s.trim()).filter(Boolean).map((s) => s.split(":"));

/** Name of a column → { field, own (the portal's own name), rank (0 = certain), second }. */
export function columnNames(portalColumns, portalNames) {
  const own = new Set(Object.keys(portalColumns).map(key)), names = new Map();
  for (const [n, field] of Object.entries(portalNames)) names.set(n, { field, own: own.has(n), rank: 0 });
  for (const [field, list] of Object.entries(SAME)) for (const n of list) if (!names.has(n)) names.set(n, { field, own: own.has(n), rank: 0 });
  // "Budget" is the approved budget in the portal's own template only when written so; alone it stays open.
  LOOSE.forEach(([n, field, second], i) => { if (!names.has(n) || field === BUDGET) names.set(n, { field, own: false, rank: i + 1, second }); });
  return names;
}

/** A heading of amounts that the portal has no column for ("Committed", "Contingency"): said in amber, so nobody misses it. */
export const MONEY_WORD = /\b(?:budgets?|costs?|amounts?|values?|prices?|sums?|funds?|funding|fees?|spen[dt]|spending|paid|payments?|invoiced?|committed|commitments?|contingency|forecast|remaining|balance|variance|approved|sanctioned|released?|requested|grants?|vat|tax)\b(?!.*\b(?:date|by|no\.?|number|ref|code|status)\b)/i;

/** Names that follow a pattern: "Works No.", "Road scheme", "Area manager". The rank puts them behind every known name. */
export const NAME_PATTERNS = [
  [/^(?:(?:project|scheme|store|shop|job|works?|programme|program|road|building|capital|projekt) ?-?)?(?:nos?\.?|nr\.?|num(?:ber)?|ref\.?|ref(?:erence)? (?:no\.?|number)|id|code)$/, "code"],
  [/^(?!.* of )[a-z][a-z &-]* (?:scheme|project)$/, "name"],
  [/^[a-z][a-z &-]* (?:manager|lead|engineer)$/, "manager"],
];
export const PATTERN_RANK = 900;

// ── people ──
const NOBODY = /^(n\/?a|tb[acd]|none|nobody|unassigned|vacant|open|to be (confirmed|decided|appointed|assigned))$/i;
/** "Sam Carter / Priya Shah" → both names; placeholders such as TBC are no names. */
export const peopleIn = (text) => [...new Set(String(text || "").split(/\s*[;/&\n]\s*|\s+and\s+/i).map((s) => s.replace(/\s+/g, " ").trim())
  .filter((s) => /[^\d\s.,?-]{2}/.test(s) && !NOBODY.test(s)))];
