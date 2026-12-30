// Scene 33: Activity Log. The shape is described in index.js.
import { sayInt, sayDate } from "../live/say.js";
import { MONTH_NAMES, fmtDayGB } from "../live/format.js";

const TITLE = '[data-tour="log-title"]', OPENED = "[data-log-open]", LINE = "[data-log-id]";
const NEWEST = 200, WEEK = 7 * 86400000;   // NEWEST: also the page's own limit in the Simulation (ActivityLogPage)
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const at = (r) => Date.parse(r.created_at);

// ── what leaves the portal ───────────────────────────────────────────────────
// Kinds whose sentence names a record. Any other kind's may quote a message, a to-do, a payee or a password: the row keeps who, what kind and when.
const NAMED = new Set(["projects", "comments", "user_profiles", "project_assignments", "project_tasks", "past_project_tasks", "past_projects", "project_cashflows", "project_risks",
  "project_attachments", "project_raci", "carry_forward_projects", "lessons_learned", "benefits_realized", "benefit_realization", "campuses", "cost_centers", "sectors", "segments",
  "regions", "epdd_pdds", "project_pcrs", "pmo_achievements", "board_reports", "inventory_items"]);
// Old and new values: only a project's or a task's figures, dates and stage.
const VALUES = new Set(["pct_complete", "status", "workflow_stage", "bac", "su_requested_amount", "df_recommended_amount", "amount_released", "actual_cost", "payments_made", "start_date", "end_date",
  "actual_start_date", "actual_end_date", "budget_release_date", "pcd_received_date", "duration_months"]);
const OF = new Set(["projects", "project_tasks", "past_project_tasks"]);
const part = (o, keys) => Object.fromEntries(keys.map((k) => [k, o[k] ?? null]));
function cleanLog(row) {
  const out = { ...row }, d = row.details;
  if (row.summary != null && !NAMED.has(row.entity_type)) out.summary = row.entity_type === "session" ? "Signed in" : "Details not shown here";
  if (d != null) out.details = OF.has(row.entity_type) && d.old && d.new && Array.isArray(d.changed) && d.changed.length && d.changed.every((k) => VALUES.has(k))
    ? { changed: d.changed, old: part(d.old, d.changed), new: part(d.new, d.changed) } : null;
  return out;
}
const cleanSent = (row) => (row.channel === "password_reset" || row.channel === "email_invite" ? { ...row, channel: "Account email" } : row);

// ── the change that is opened ────────────────────────────────────────────────
const num = (v) => Number(v).toLocaleString("en-US"), pkr = (v) => `PKR ${num(Math.round(v))}`;
const amount = (v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)} million` : `${Math.round(v / 1e3)} thousand`);
const isNum = (v) => typeof v === "number", isDay = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v);
const money = (key, what) => ({ key, ok: (a, b) => isNum(a) && isNum(b) && b >= 1000, cap: (a, b) => `${what} now ${amount(b)}`, page: pkr });
const date = (key, what) => ({ key, ok: (a, b) => isDay(a) && isDay(b), cap: (a, b) => `${what} set to ${Number(b.slice(8, 10))} ${MONTH_NAMES[b.slice(5, 7) - 1]}`, say: (a, b) => `${what} set to ${sayDate(b)}`, page: fmtDayGB });
const STAGES = { pdd_not_submitted: "PDD Not Submitted", identified: "PDD Submitted", df_review: "DF Review", ed_review: "ED Review", mt_review: "MT Review", approved: "Approved", closed: "Closed" }, STEPS = Object.keys(STAGES);
// In this order, then the newest: progress made, budget released, actual dates, other budgets, a stage reached. Never a planned date that moved, nor progress that was nil until then.
const KINDS = [
  { key: "pct_complete", ok: (a, b) => isNum(a) && isNum(b) && a > 0 && b > a, cap: (a, b) => `progress from ${num(a)} to ${num(b)} percent`, page: num },
  { ...money("amount_released", "a released budget"), ok: (a, b) => isNum(a) && isNum(b) && b >= 1000 && b > a },
  date("actual_end_date", "an actual finish"), date("actual_start_date", "an actual start"), date("budget_release_date", "a release date"),
  money("bac", "an approved budget"), money("df_recommended_amount", "a recommended budget"), money("su_requested_amount", "a requested budget"),
  { key: "workflow_stage", ok: (a, b) => STEPS.includes(a) && STEPS.indexOf(b) > STEPS.indexOf(a) && (b !== "closed" || a === "approved"), cap: (a, b) => `a project moved to ${STAGES[b]}`, page: (v) => STAGES[v] },
];
/** Progress that was entered in one leap: such a record is not opened. */
const leap = (d) => d.changed.includes("pct_complete") && Number(d.new.pct_complete) - Number(d.old.pct_complete) > 50;
/** The page folds three or more changes of one kind, each within two minutes of the next, into one line: such a change cannot be opened. */
function folded(row, rows) {
  const t = rows.filter((r) => r.action === row.action && r.entity_type === row.entity_type).map(at).sort((a, b) => a - b), i = t.indexOf(at(row));
  let n = 1;
  for (let k = i; t[k] - t[k - 1] <= 120000; k--) n++;
  for (let k = i; t[k + 1] - t[k] <= 120000; k++) n++;
  return n >= 3;
}

export default {
  scene: 33, key: "log", title: "Activity Log",
  // The newest rows. `clean` runs before a row leaves the portal and is checked again on arrival. The type of `id` is the database's own.
  tables: {
    activity_log: { cols: "id:j,actor_id:u,actor_name:t,actor_role:t,action:t,entity_type:t,summary:t,details:j,created_at:ts", filter: `limit=${NEWEST}`, order: "created_at.desc", rows: NEWEST, clean: cleanLog },
    notifications_log: { cols: "id:j,channel:t,status:t,recipient_id:u,project_code:t,created_at:ts", filter: `limit=${NEWEST}`, order: "created_at.desc", rows: NEWEST, clean: cleanSent },
  },
  plan: (tables, ctx) => {
    const rows = tables.activity_log || [], sent = tables.notifications_log || [], picks = [];
    for (const r of rows) {
      const d = r.details;
      if (!d || !r.actor_id || ctx.testAccounts.includes(r.actor_id) || leap(d) || folded(r, rows)) continue;
      const k = KINDS.findIndex(({ key, ok, page }) => d.changed.includes(key) && ok(d.old[key], d.new[key]) && page(d.old[key]) !== page(d.new[key]));
      if (k >= 0) picks.push({ k, at: at(r), id: r.id, from: d.old[KINDS[k].key], to: d.new[KINDS[k].key] });
    }
    const best = picks.sort((a, b) => a.k - b.k || b.at - a.at || cmp(String(a.id), String(b.id)))[0];
    // The week's changes, as the page counts them: a whole figure only when the rows read go back that far.
    const since = ctx.now - WEEK, whole = (list) => list.length < NEWEST || list.some((r) => at(r) <= since);
    return { skip: rows.length ? null : "nothing has been recorded yet", move: best ? { id: best.id, key: KINDS[best.k].key, from: best.from, to: best.to } : null,
      week: whole(rows) && whole(sent) ? rows.filter((r) => at(r) > since && r.action !== "login").length : 0 };
  },
  slots: {
    logMove: ({ move: m }) => { const k = KINDS.find((x) => x.key === m.key), cap = k.cap(m.from, m.to); return { cap, say: k.say ? k.say(m.from, m.to) : cap, screen: `${k.page(m.from)} → ${k.page(m.to)}` }; },
    logWeek: (p) => { const w = `change${p.week === 1 ? "" : "s"}`; return { cap: `${p.week} ${w}`, say: `${sayInt(p.week)} ${w}`, screen: `${p.week.toLocaleString("en-US")} ${w} in the last 7 days` }; },
  },
  lines: [{ id: "s33", minHold: 6,
    main: [
      { name: "move", when: (p) => !!p.move, caption: "Nothing changes unseen: who, what and when. Here, {logMove}.", figures: [`logMove@${OPENED}`] },
      { name: "week", when: (p) => p.week > 0, caption: "Nothing changes unseen: who, what and when. {logWeek} in the last seven days.", figures: [`logWeek@${TITLE}`] },
      { name: "main", caption: "Nothing changes unseen: the log keeps who, what and when." },
    ],
    short: "Nothing changes unseen: who, what and when.", fallbacks: ["short"] }],
  steps: (H, p) => {
    const row = p.move ? H.attr("data-log-id", p.move.id) : null, open = (a) => !a.plain("s33");
    return {
      page: "log",
      beats: [
        { say: "s33" },
        { do: "revealNav", arg: "log" },
        { nav: "log", ready: LINE },
        { spot: [TITLE], pad: 10, fit: true },
        { word: "here", frac: 0.5, scroll: row || LINE, block: "center" },
        // The change is opened first: the light then takes the whole of it, once.
        ...(row ? [{ when: open, click: `${row} > [role="button"]`, label: "a change" }, { wait: OPENED, when: open, label: "its old and new value" }] : []),
        { spot: [{ union: () => (row ? H.texts(H.q(row), 300) : H.qa(LINE).slice(0, 3)) }], pad: 16, fit: "roomy", view: { near: 1.6 } },
      ],
    };
  },
  guard: { nav: ["log"], click: [{ name: "log-line", sel: '[data-log-id] > [role="button"]', row: true }] },
};
