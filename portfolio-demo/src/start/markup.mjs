// Builds the start screen's HTML while the demo is built (build.mjs). It stands in the page as it is: no script is
// needed to see it, and nothing replaces it later. Everything it says about the data is counted from the data.
import { LOOKS } from "./looks.js";
import { OWNER, OWNER_URL, YEAR, PRODUCT, ROLES, PRIVACY, TERMS } from "./texts.js";
import { threads, pathData } from "./river.js";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export const MARK = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M14 54V30a18 18 0 0 1 36 0v24" fill="none" stroke="currentColor" stroke-width="4.5"/><path d="M8 56h48" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><g fill="var(--accent)"><rect x="21" y="35" width="5.4" height="16" rx="1.4"/><rect x="29.3" y="29" width="5.4" height="22" rx="1.4"/><rect x="37.6" y="35" width="5.4" height="16" rx="1.4"/></g></svg>`;

// What the start screen counts. seed = the invented data as the demo starts with it.
export function countAll(seed) {
  const t = seed.tables, capex = t.projects.filter((p) => p.portfolio === "capex");
  const pm = t.user_profiles.find((u) => u.username === "nfairweather");
  const mine = new Set(t.project_assignments.filter((a) => a.user_id === pm?.id).map((a) => a.project_id));
  const order = t.campuses.map((c) => c.name).filter((n) => capex.some((p) => p.campus === n));
  for (const p of capex) if (!order.includes(p.campus)) order.push(p.campus);
  const step = (p) => (p.payments_made > 0 ? 4 : p.amount_released > 0 ? 3 : /approved|closed/.test(p.workflow_stage) ? 2 : /review/.test(p.workflow_stage) ? 1 : 0);
  const rows = capex.map((p) => [Math.max(1, Math.round((p.df_recommended_amount || p.su_requested_amount || 0) / 1e5)), step(p), order.indexOf(p.campus), mine.has(p.id) ? 1 : 0]);
  const years = new Set(t.sap_projects.map((p) => p.launch_year || p.budget_year || p.fiscal_year).filter(Boolean));
  return { rows, projects: capex.length, sites: order.length, mine: rows.filter((r) => r[3]).length, all: t.sap_projects.length, years: years.size };
}

// One rule per look: its variables, and the river's colours.
export function lookRules() {
  return Object.entries(LOOKS).map(([id, L]) => {
    const vars = Object.entries(L.v).map(([k, v]) => `--${k}:${v}`).join(";");
    const river = L.river.in.map((c, i) => `--i${i}:${c}`).concat(L.river.out.map((c, i) => `--o${i}:${c}`)).join(";");
    return `html[data-look="${id}"]:not([data-front="in"]){background:${L.v.bg}}:where(html[data-look="${id}"]) .f-v,.f-v[data-look="${id}"]{color-scheme:${L.mode};${vars};${river};--blend:${L.mode === "dark" ? "screen" : "multiply"};--face:"${L.face.family}";--face-w:${L.face.weight};--face-s:${L.face.space};--face-k:${L.face.size}}`;
  }).join("");
}

function still(rows, shape, box, axis) {
  const q = threads(rows, shape), tall = shape === "tall", id = tall ? "t" : "w";
  const dir = tall ? `x1="0" y1="0" x2="0" y2="1000"` : `x1="0" y1="0" x2="1000" y2="0"`;
  const grads = [0, 1, 2, 3, 4].map((i) => `<linearGradient id="fr-${id}${i}" gradientUnits="userSpaceOnUse" ${dir}>` +
    `<stop offset="0" stop-color="var(--i${i % 3})"${tall ? ` stop-opacity="0"` : ""}/>${tall ? `<stop offset=".2" stop-color="var(--i${i % 3})"/>` : ""}<stop offset=".42" stop-color="var(--i1)"/><stop offset=".58" stop-color="var(--o${i})"/>` +
    `${tall ? `<stop offset=".78" stop-color="var(--o${i})"/>` : ""}<stop offset="1" stop-color="var(--o${i})"${tall ? ` stop-opacity="0"` : ""}/></linearGradient>`).join("");
  const paths = q.map((t) => `<path${t.mine ? ` class="m"` : ""} style="--w:${t.w.toFixed(1)}" stroke="url(#fr-${id}${t.step})" d="${pathData(t, shape, box, axis)}"/>`).join("");
  return `<svg class="${shape}" viewBox="0 0 1000 1000" preserveAspectRatio="none"><defs>${grads}</defs><g class="f-lit"><g id="fr-${id}">${paths}</g><use href="#fr-${id}" style="--k:3;--p:6px" opacity=".1"/><use href="#fr-${id}" style="--k:6;--p:15px" opacity=".045"/></g></svg>`;
}

// The line of ticks in a role's card: one per project, the ones that role works with are lit; thin = may only read.
function ticks(rows, kind) {
  const n = rows.length, max = Math.max(...rows.map((r) => r[0]));
  const order = rows.map((r, i) => i).sort((a, b) => rows[a][2] - rows[b][2] || rows[b][0] - rows[a][0]);
  return `<svg class="ticks" viewBox="0 0 ${n * 10} 10" preserveAspectRatio="none" aria-hidden="true">` + order.map((id, k) => {
    const r = rows[id], on = kind !== "project_manager" || r[3], w = kind === "guest" ? 2.2 : 5.4;
    return `<rect x="${k * 10 + 5 - w / 2}" width="${w}" height="10" fill="${on ? `var(--o${r[1]})` : "var(--muted)"}"${on ? "" : ` opacity=".28"`}/>`;
  }).join("") + `</svg>`;
}

const PLAY = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.6 1.2 14 8 2.6 14.8z" fill="currentColor"/></svg>`;

// minutes = { short, full }: how long the two tours take; pages = how many pages the PMO admin can open.
export function startMarkup({ seed, minutes, pages }) {
  const c = countAll(seed), fill = (s) => s.replace("{all}", c.projects).replace("{n}", c.mine);
  const min = (n) => `${n} minute${n === 1 ? "" : "s"}`;
  const facts = [[c.projects, "projects in this year's plan"], [c.all, c.years === 10 ? "projects over ten years" : `projects over ${c.years} years`], [pages, "pages, every one works"]];
  return `<div id="front" class="dm-entry f-v" data-role="pmo"><div class="f-page">
<header class="f-top"><div class="f-brand">${MARK}<div><b>${esc(PRODUCT)}</b><small>Interactive demo<span>, invented data</span></small></div></div>
<div class="f-by"><span>Designed and built by <b>${esc(OWNER)}</b></span><a class="f-hire" href="${OWNER_URL}" target="_blank" rel="noopener noreferrer" data-cta="entry"><span>Contact me<em> on Upwork</em></span><span aria-hidden="true">↗</span></a></div></header>
<div class="f-load" role="progressbar" aria-label="Loading the portal" aria-valuemin="0" aria-valuemax="100"><i></i></div>
<main>
<div class="f-say"><h1 id="dm-title"><span>Every project, <em>every budget,</em></span> <span><em>one clear picture.</em></span></h1>
<p>A complete portal for a capital projects office: proposals, approvals, budgets, payments, sites and reports. Try anything, it all works.</p></div>
<div class="f-gate"><div class="f-river" aria-hidden="true" data-rows="${JSON.stringify(c.rows)}">${still(c.rows, "wide", { w: 1440, h: 432 }, .54)}${still(c.rows, "tall", { w: 390, h: 262 }, .5)}</div>
<button type="button" class="f-start" data-start="highlights"><i>${PLAY}</i><span><b>Take the tour</b><small><span class="f-wide">about ${min(minutes.short)}</span><span class="f-slim">about a minute</span></small></span></button></div>
<div class="f-more"><button type="button" data-start="explore">Explore as&nbsp;<span data-as>PMO admin</span></button><button type="button" class="f-wide" data-start="tour">Full tour, ${min(minutes.full)}</button></div>
<p class="f-slim f-hint">On a computer there is a full tour of ${min(minutes.full)}.</p>
<div class="f-pick">
<div class="f-head"><h2 id="f-who">Look around as</h2><span>Role and look can be changed at any time inside.</span></div>
<div class="f-roles" role="radiogroup" aria-labelledby="f-who">${ROLES.map((r, i) => `<button type="button" class="f-card f-role dm-role" role="radio" aria-checked="${i === 0}" tabindex="${i ? -1 : 0}" data-role="${r.id}"><b>${esc(r.title)}<i class="f-dot"></i></b><p>${esc(fill(r.line))}</p>${ticks(c.rows, r.id)}</button>`).join("")}</div>
<div class="f-head"><h2 id="f-in">In this look</h2></div>
<div class="f-looks" role="radiogroup" aria-labelledby="f-in">${Object.entries(LOOKS).map(([id, L], i) => `<button type="button" class="f-card f-look" role="radio" aria-checked="${i === 0}" tabindex="${i ? -1 : 0}" data-pick="${id}" title="${esc(L.blurb)}" style="--p-side:${L.v.side};--p-page:${L.v.bg};--p-hero:${L.mode === "dark" ? L.v.card2 : L.v.card}"><span class="pic"><img alt="" data-look-img="${id}"></span><b><span>${esc(L.name)}${L.tag ? `<small>${esc(L.tag)}</small>` : ""}</span><i class="f-dot"></i></b></button>`).join("")}</div>
</div></main>
<footer class="f-foot"><div class="f-facts">${facts.map(([n, t]) => `<span><b>${n}</b> ${esc(t)}</span>`).join("")}</div>
<div class="f-legal"><p>${esc(PRIVACY)}</p><p>© ${YEAR} ${esc(OWNER)}. All rights reserved. <button type="button" class="f-link" aria-expanded="false" data-terms-open>Terms of use</button></p></div>
<p class="f-terms" data-terms hidden>${esc(TERMS)}</p></footer>
</div></div>
<div id="f-cover" class="f-v" aria-hidden="true"><div class="c-page"><i class="c-bar"></i><i class="c-side"></i><i class="c-top"></i><i class="c-hero"></i><i class="c-row"></i><i class="c-tabs"></i><i class="c-line"></i></div><div class="c-ring"></div></div>`;
}
