// Compares a visitor's list (readFile.js) with the portal: which projects it updates, adds and removes, and what follows for a
// project from the little that most lists say. Nothing is saved here; the preview shows the result, saveImport.js carries it out.
import { key, peopleIn, meaningOf, GIVEN_UP } from "./vocabulary.js";
import { tolerance } from "./readFile.js";
import { CHOICES, valuesOf, changesOf } from "./projectValues.js";

const isCapex = (p) => (p.portfolio || "capex") === "capex";
const decided = (stage) => stage === "approved" || stage === "closed";

/** The ways to recognise a project, the surest first. */
const nameOf = (x) => (x.noName ? "" : key(x.name)), codeOf = (x) => key(x.code), both = (x) => (codeOf(x) && nameOf(x) ? codeOf(x) + "\n" + nameOf(x) : "");
const atSite = (of) => (x) => (of(x) && key(x.campus) ? of(x) + "\n" + key(x.campus) : "");
const WAYS = [atSite(both), both, (x) => (x.serial ? "" : codeOf(x)), atSite(nameOf), nameOf];
const facetsOf = (row) => ({ code: row.f.code, name: row.f.name, campus: row.f.campus, noName: row.noName, serial: row.serial });

/** Rows and the CAPEX projects they stand for: { hits: Map(row → project), gone: projects the list does not name }. */
const dateText = (iso) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export function matchProjects(rows, projects) {
  const capex = projects.filter(isCapex), hits = new Map(), taken = new Set();
  for (const way of WAYS) {
    const by = new Map();
    for (const p of capex) { const k = way(p); if (k && !taken.has(p.id)) by.set(k, [...(by.get(k) || []), p]); }
    for (const row of rows) {
      const p = hits.has(row) ? null : by.get(way(facetsOf(row)))?.shift();
      if (p) { hits.set(row, p); taken.add(p.id); }
    }
  }
  return { hits, gone: capex.filter((p) => !taken.has(p.id)) };
}

/** A row that names an investment project (and no CAPEX project) is left alone: this import only touches the capital portfolio. */
function isInvestment(row, projects) {
  const x = facetsOf(row);
  for (const way of [both, codeOf, nameOf]) {
    const k = way(x);
    if (!k) continue;
    if (projects.some((p) => isCapex(p) && way(p) === k)) return false;
    if (projects.some((p) => !isCapex(p) && way(p) === k)) return true;
  }
  return false;
}

/**
 * read: from readList(); portal: { projects, managers: [{ id, full_name }], assignments: [{ project_id, user_id }],
 * lookups: { sectors, regions, segments, cost_centers, campuses } }; ctx: { today, stageLabel(stage), months(start, end), setByHand(project) }.
 * → rows with { was (the known project or null), values (projectValues.js), changes, managers (to assign), leads (all of its managers) },
 * and what the preview needs to say.
 */
/** The line in a project's notes that keeps the list's own mark. */
const MARK = /^.{1,60} in your list: .{1,60}$/;
const placeless = (name) => key(name).replace(/\b(?:campus|site|region|branch|plant)(?:es|s)?\b/g, "#");
export function planImport(read, portal, ctx) {
  const { today, stageLabel } = ctx, notes = read.notes.slice(), facts = read.facts;
  const rows = read.rows.filter((row) => {
    if (!isInvestment(row, portal.projects)) return true;
    notes.push({ at: row.at, one: `${row.at}: ${row.f.name || row.f.code} is an investment project, so the row was left out` });
    return false;
  });
  const { hits, gone } = matchProjects(rows, portal.projects), isSample = ctx.isSample || (() => false);
  // The sample's investment projects are part of the sample: they go when none of its projects is in the list.
  const investments = [...hits.values()].some(isSample) ? [] : portal.projects.filter((p) => !isCapex(p) && isSample(p));
  const says = { approvedByBudget: 0, heldBack: 0, marks: 0, markHead: "", typed: 0, fullByStage: 0, worked: 0, workedDone: 0, workedBudget: 0, noStage: 0,
    budgetForRecommended: false, noProgress: false, someProgress: 0, paidIsCost: false, otherManager: 0 };
  // every status word of the list: what it means, on how many projects, and at which stages they stand now
  const statusWords = new Map(), wordOf = (s) => { const w = statusWords.get(s.key) || { key: s.key, said: s.said, n: 0, kept: 0, stages: new Map(), means: "", chosen: false, held: false, unknown: false, own: false }; statusWords.set(s.key, w); w.n++; return w; };
  const priorityWords = new Map(), odd = new Map(), people = new Map();
  const nameOfUser = new Map(portal.managers.map((u) => [u.id, u.full_name])), knownPeople = new Set(portal.managers.map((u) => key(u.full_name)));

  for (const row of rows) {
    const { f, tol } = row, was = hits.get(row);
    if (was && facts.siteFrom && f.campus) { f.region_name = f.campus; delete f.campus; }           // a project the portal knows keeps its site
    const now = (field) => (f[field] === undefined ? was?.[field] : f[field]);
    const did = () => f.pct_complete > 0 || (!!f.actual_start_date && f.actual_start_date <= today) || ["actual_cost", "payments_made", "amount_released"].some((x) => f[x] > 0);
    // What was paid is also what the project has cost, as long as the list has no cost of its own.
    if (row.paidIsCost && f.payments_made > 0 && (!was || (Number(was.actual_cost) || 0) === (Number(was.payments_made) || 0))) { f.actual_cost = f.payments_made; tol.actual_cost = tol.payments_made; says.paidIsCost = true; }
    if (was && row.serial && key(was.code)) delete f.code;                                        // "13" in a column "No." counts the rows, it is no new ID
    const sameAs = (field, amount) => Math.abs(f[field] - (Number(amount) || 0)) <= (tol[field] ?? tolerance());

    if (row.oddStage && f.workflow_stage === undefined && !was) {
      const k = row.oddStage.head + "\n" + row.oddStage.key + (f.bac > 0);
      odd.set(k, [...(odd.get(k) || []), row]);
    }
    // An empty cell does not take a stage or an approval away from a project the portal knows.
    if (was && f.workflow_stage === null) delete f.workflow_stage;
    if (was && f.workflow_stage === undefined && f.bac === null && decided(was.workflow_stage) && ["df_recommended_amount", "su_requested_amount"].some((x) => f[x] > 0 && sameAs(x, was.bac))) delete f.bac;
    let stage = f.workflow_stage === undefined ? was?.workflow_stage : f.workflow_stage;

    // The list has one amount column only, the approved budget: it is the recommended and requested amount too.
    if (!was && row.noRecommended && f.bac > 0) {
      f.df_recommended_amount = f.bac; tol.df_recommended_amount = tol.bac;
      f.su_requested_amount ??= f.bac;
      says.budgetForRecommended = true;
    }
    // No stage, but work was done: it must have been approved.
    // So does a word the portal does not know ("Snagging"), unless it says that the project was given up.
    if (!was && !f.workflow_stage && did() && !GIVEN_UP.test(row.oddStage?.said || "")) {
      f.workflow_stage = stage = f.pct_complete >= 100 ? "closed" : "approved";
      row.worked = true;
      if (row.oddStage) row.oddStage.worked = stage; else { says.worked++; if (stage === "closed") says.workedDone++; }
      const from = f.bac > 0 ? null : ["df_recommended_amount", "su_requested_amount"].find((x) => f[x] > 0);
      if (from) { f.bac = f[from]; tol.bac = tol[from]; says.workedBudget++; }
    }
    // An approved budget without a stage means approved; with a stage before the approval the amount is only recommended so far.
    if (f.bac > 0 && !decided(stage) && !(was && f.workflow_stage && sameAs("bac", was.bac))) {
      if (!f.workflow_stage || row.stage?.notBegun) {
        if (!row.oddStage && !row.stage?.notBegun) says.approvedByBudget++;
        f.workflow_stage = stage = "approved";
      } else {
        for (const x of was ? ["df_recommended_amount"] : ["df_recommended_amount", "su_requested_amount"]) if (!(f[x] > 0)) { f[x] = f.bac; tol[x] = tol.bac; }
        f.bac = 0; says.heldBack++;
      }
    }
    // Stopped for now, after work was done or money was spent: it had been approved.
    if (row.stage?.held && !decided(stage) && did() && !was) {
      f.workflow_stage = stage = "approved";
      const from = f.bac > 0 ? null : ["df_recommended_amount", "su_requested_amount"].find((x) => f[x] > 0);
      if (from) { f.bac = f[from]; tol.bac = tol[from]; }
    }
    if (row.stage && !row.stage.yesNo) {
      const s = wordOf(row.stage);
      Object.assign(s, { means: meaningOf(row.stage), chosen: !!row.stage.chosen, held: !!row.stage.held, own: row.stage.own });
      if (!row.stage.own && (row.stage.notBegun || row.stage.held) && was && f.workflow_stage !== "approved") { delete f.workflow_stage; stage = was.workflow_stage; s.kept++; }   // "Planned" says nothing new about a known project
      else s.stages.set(stage, (s.stages.get(stage) || 0) + 1);
    }
    if (row.oddStage) { const s = wordOf(row.oddStage); s.unknown = true; s.givenUp = GIVEN_UP.test(row.oddStage.said); s.stages.set(stage || "identified", (s.stages.get(stage || "identified") || 0) + 1); }
    if (row.prioritySaid) priorityWords.set(row.prioritySaid.toLowerCase(), { said: row.prioritySaid, as: f.priority });
    // "Budget" alone is also the approved budget once a project is approved.
    if (row.budgetAlone !== undefined && decided(stage) && (row.budgetAlone > 0 || !row.worked)) { f.bac = row.budgetAlone; tol.bac = tol.su_requested_amount ?? tol.df_recommended_amount; }
    if (stage === "closed" && (f.pct_complete === null || (!was && f.pct_complete === undefined))) { f.pct_complete = 100; says.fullByStage++; }

    // ── the actual dates that follow ──
    const start = now("start_date"), end = now("end_date"), works = f.pct_complete > 0 || stage === "closed", startPassed = !!start && start <= today, done = stage === "closed" || f.pct_complete >= 100;
    if (was?.actual_start_date && f.actual_start_date === null && (works || did() || was.pct_complete > 0)) delete f.actual_start_date;
    if (was?.actual_end_date && f.actual_end_date === null && done) delete f.actual_end_date;
    // No actual date is made up: what the list does not give stays a dash. That work has begun is told by its % complete.
    // What the list says about the work itself: its own word as it was typed (own_status), and what that and its figures mean (own_state:
    // "running", "not_started", "done"; null = not said). Not said stays not said: pct_complete is null then, and only a passed finish is late.
    if (!was || was.own_state !== undefined) {
      const begun = f.pct_complete > 0 || (!!f.actual_start_date && f.actual_start_date <= today) || f.actual_cost > 0 || f.payments_made > 0 || (f.amount_released > 0 && (!start || start <= today));
      const word = row.stage?.own && was && stage === was.workflow_stage ? null : row.stage?.said || row.oddStage?.said || null;      // the portal's own export says nothing new
      if (word || !was) f.own_status = word;
      const chosen = row.stage?.chosen, stopped = row.stage?.held || GIVEN_UP.test(row.oddStage?.said || "");
      f.own_state = done ? "done" : chosen ? (chosen === "waiting" ? "not_started" : chosen) : stopped ? null : row.stage?.underWay || begun ? "running" : row.stage?.notBegun || !decided(stage) || (start && start > today) ? "not_started" : null;
      if (was && !word && f.own_state !== "done" && !(f.own_state === "running" && begun && was.own_state !== "done")) delete f.own_state;                       // nothing was said: what was known stays
    }

    // Late is worked out from the planned dates and the % complete, as the pages explain it. A mark of the list ("RAG: Red", "Delayed") counts
    // where that cannot be done; else it stands in the project's notes as what it is.
    const noted = (text) => String(text || "").split("\n").filter((line) => !MARK.test(line)).join("\n");
    if (row.mark && start && end && now("pct_complete") != null) {
      f.manual_schedule_flag = was && ctx.setByHand?.(was) ? undefined : null;
      if (f.manual_schedule_flag === undefined) delete f.manual_schedule_flag;
      f.notes = [noted(now("notes")), `${row.mark.head} in your list: ${row.mark.said}`].filter(Boolean).join("\n");
      says.marks++; says.markHead = row.mark.head;
    }

    if (!was && !f.project_type) { f.project_type = "Budgeted"; says.typed++; }
    // A "delayed" that an earlier import set goes when the list says the work goes on or is finished; one set by hand stays.
    if (was && !row.stage?.late && (row.stage?.underWay || (stage === "closed" && was.workflow_stage !== "closed")) && f.manual_schedule_flag === undefined && was.manual_schedule_flag === "delayed" && !ctx.setByHand?.(was)) f.manual_schedule_flag = null;

    row.leads = row.managers = peopleIn(f.manager);
    if (row.managers.length) {
      const before = was ? portal.assignments.filter((a) => a.project_id === was.id).map((a) => key(nameOfUser.get(a.user_id))) : [];
      const same = was && row.managers.length === before.length && row.managers.every((m) => before.includes(key(m)));
      if (same) row.managers = [];
      else { for (const m of row.managers) people.set(key(m), m); if (was) says.otherManager++; }
    } else if (was) row.leads = portal.assignments.filter((a) => a.project_id === was.id).map((a) => nameOfUser.get(a.user_id)).filter(Boolean);
    if (!was && stage === "approved" && !facts.hasProgress && startPassed) says.noProgress = true;
    if (!was && facts.hasProgress && f.pct_complete == null) says.someProgress++;
    if (!was && !row.oddStage && !f.workflow_stage) says.noStage++;
  }
  const newManagers = [...people].filter(([k]) => !knownPeople.has(k)).map(([, name]) => name);

  // Plain faults of the list: an ID on several rows, a finish before its start. Every row is kept as it stands.
  const byId = new Map(), low = (at) => at.replace(/^Row/, "row"), rowsOf = (list) => { const all = list.map((row) => low(row.at)); return all.every((x) => /^row \d+$/.test(x)) ? "rows " + all.map((x) => x.slice(4)).join(", ").replace(/, ([^,]*)$/, " and $1") : all.join("; "); };
  for (const row of rows) if (key(row.f.code) && !row.serial) byId.set(key(row.f.code), [...(byId.get(key(row.f.code)) || []), row]);
  for (const list of byId.values()) if (list.length > 1) notes.push({ at: list[0].at, one: `${list.length} rows carry the ID ${list[0].f.code}: ${rowsOf(list.slice(0, 6))}${list.length > 6 ? " and more" : ""}. ${list.length === 2 ? "Both" : "All"} are kept`, group: "same id", many: (n, a, b) => `${n} project IDs stand on more than one row (${a} to ${b}). Every row is kept` });
  for (const row of rows) if (row.f.start_date && row.f.end_date && row.f.end_date < row.f.start_date) notes.push({ at: row.at, one: `${row.at}: the finish (${dateText(row.f.end_date)}) is before the start (${dateText(row.f.start_date)}). Both are kept`, group: "finish first", many: (n, a, b) => `${n} projects finish before they start (${a} to ${b}). The dates are kept` });

  // A stage the portal does not know: one line for each word, with what becomes of the projects.
  for (const list of odd.values()) list.forEach((row, i) => {
    const { said, head, note } = row.oddStage, n = list.length, one = n === 1, worked = list.filter((x) => x.oddStage.worked), closed = worked.filter((x) => x.oddStage.worked === "closed").length, budget = row.f.bac > 0 && !worked.length;
    notes[note] = i ? null : { at: row.at, one: `${one ? row.at + ": " : ""}“${said}” under ${head} ` + (GIVEN_UP.test(said) ? `says that ${one ? "this project was" : `these ${n} projects were`} given up. ${one ? "It stays" : "They stay"} in the totals and ${one ? "counts" : "count"} as not approved: take ${one ? "it" : "them"} out of the list to leave ${one ? "it" : "them"} out` : "is not a known value; " + (worked.length
      ? `${one ? "this project has" : worked.length === n ? `these ${n} projects have` : `${worked.length} of these ${n} projects ${worked.length === 1 ? "has" : "have"}`} work done and count${worked.length === 1 ? "s" : ""} as “${stageLabel(closed === worked.length ? "closed" : "approved")}”${closed && closed < worked.length ? ` (${closed} at 100% as “${stageLabel("closed")}”)` : ""}${worked.length < n ? `, the others start at “${stageLabel("identified")}”` : ""}`
      : budget
      ? `${one ? "this project has" : `these ${n} projects have`} an approved budget and count${one ? "s" : ""} as “${stageLabel("approved")}”`
      : `${one ? "this project starts" : `these ${n} projects start`} at “${stageLabel("identified")}”`) + ". Say what it means under “What your words mean”") };
  });

  const newValues = {};
  for (const [table, , field] of CHOICES) {
    // The screen may say "Site" where the portal has stored "Campus" ("Lakeside Site Administration" in an exported list): the same one.
    const names = new Set((portal.lookups[table] || []).map((x) => key(x.name))), stored = new Map((portal.lookups[table] || []).map((x) => [placeless(x.name), x.name]));
    for (const { f } of rows) if (f[field] && !names.has(key(f[field])) && stored.has(placeless(f[field]))) f[field] = stored.get(placeless(f[field]));
    const known = new Set((portal.lookups[table] || []).map((x) => x.name.toLowerCase())), add = new Map();
    for (const { f } of rows) if (f[field] && !known.has(f[field].toLowerCase()) && !add.has(f[field].toLowerCase())) add.set(f[field].toLowerCase(), f[field]);
    newValues[table] = [...add.values()];
  }
  const nameIn = Object.fromEntries(CHOICES.map(([table]) => [table, new Map((portal.lookups[table] || []).map((x) => [x.id, x.name]))]));
  for (const row of rows) {
    const p = hits.get(row);
    row.was = p ? { ...p, ...Object.fromEntries(CHOICES.map(([table, id, field]) => [field, nameIn[table].get(p[id]) || (field === "campus" ? p.campus : null)])) } : null;
    row.values = valuesOf(row, row.was, ctx.months);
    row.changes = p ? changesOf(row.values, row.was, row.tol, tolerance) : {};
  }
  const known = rows.filter((row) => row.was), changed = known.filter((row) => Object.keys(row.changes).length || row.managers.length);
  // Lists hardly ever have a month-by-month plan: a new project with a budget and dates gets an even one (ownData.js).
  const planned = rows.filter((row) => !row.was && row.values.df_recommended_amount > 0);
  says.evenPlan = planned.length; says.evenYear = planned.filter((row) => !row.values.start_date || !row.values.end_date).length;
  return { rows, gone: [...gone, ...investments], investments: investments.length, sampleGoes: gone.length > 0 && gone.every(isSample), newValues, newManagers, facts, says, notes: notes.filter(Boolean), statusWords: [...statusWords.values()].sort((a, b) => b.unknown - a.unknown || b.n - a.n), priorityWords: [...priorityWords.values()],
    added: rows.length - known.length, updated: changed.length, unchanged: known.length - changed.length };
}
