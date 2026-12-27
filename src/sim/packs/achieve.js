// Scene 31: PMO Achievements. The shape is described in index.js.
import { sayInt, sayNumber } from "../live/say.js";
import { pktDateOf } from "../live/format.js";

const COUNT = '[data-tour="achieve-count"]', VALUE = "[data-pa-value]", RIBBON = "[data-pa-ribbon]", READING = "[data-pa-reading]";
// A fiscal year is named by the year it starts in (July).
const yearOf = (iso) => Number(iso.slice(0, 4)) - (iso.slice(5, 7) < "07" ? 1 : 0);
// An amount in the page's own rounding: [figure, letter on screen, word].
const amount = (v) => (v >= 1e6 ? [(v / 1e6).toFixed(v >= 1e8 ? 0 : 1), "M", "million"] : [String(Math.round(v / 1e3)), "K", "thousand"]);
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

export default {
  scene: 31, key: "achieve", title: "PMO Achievements",
  tables: { pmo_achievements: { cols: "id:u,title:t,achieved_on:d,details:t,category:t,credit:t,credits:j,project_id:u,past_project_id:u,value_pkr:n,removed:b,created_by:u,created_at:ts",
    filter: "removed=eq.false", order: "achieved_on.desc,created_at.desc", rows: 1000 } },
  // The one that is opened: this fiscal year's (the ribbon shows no other), one with details to read, then the largest, then the newest.
  plan: (tables, ctx) => {
    const rows = (tables.pmo_achievements || []).filter((r) => !r.removed && r.achieved_on), year = yearOf(pktDateOf(ctx.now)), worth = (r) => Number(r.value_pkr) || 0;
    const value = rows.reduce((s, r) => s + worth(r), 0);
    const best = rows.filter((r) => yearOf(r.achieved_on) === year)
      .sort((a, b) => !!b.details - !!a.details || worth(b) - worth(a) || cmp(b.achieved_on, a.achieved_on) || cmp(a.id, b.id))[0];
    return { skip: rows.length ? null : "none is recorded yet", n: rows.length, value: value >= 1000 ? value : 0, id: best?.id ?? null };
  },
  slots: {
    achN: (p) => ({ cap: String(p.n), say: sayInt(p.n), screen: `${p.n} achievement${p.n === 1 ? "" : "s"} by the PMO` }),
    achVal: (p) => { const [n, letter, word] = amount(p.value); return { cap: `${n} ${word}`, say: `${sayNumber(n)} ${word}`, screen: `PKR ${n}${letter}` }; },
  },
  lines: [{ id: "s31", minHold: 6,
    main: [
      { name: "one", when: (p) => p.n === 1, caption: "PMO Achievements: {achN} recorded so far, with its date, team and details.", figures: [`achN@${COUNT}`] },
      { name: "value", when: (p) => p.value > 0, caption: "PMO Achievements: {achN} recorded, worth {achVal}, each with its details.", figures: [`achN@${COUNT}`, `achVal@${VALUE}`] },
      { name: "main", caption: "PMO Achievements: {achN} recorded so far, each with its date, team and details.", figures: [`achN@${COUNT}`] },
    ],
    short: "PMO Achievements: {achN} recorded so far.", fallbacks: ["short"], bare: "PMO Achievements: what the office has achieved, and when." }],
  steps: (H, p) => {
    // The medal in this year's ribbon; the newest one's button when the year has none, or its month has more than the ribbon shows.
    const medal = () => H.q(H.attr("data-ribbon-medal", p.id)) || H.q("[data-pa-latest]");
    const open = (a) => !a.plain("s31");   // a short line leaves no time to read it
    return {
      page: "achievements",
      beats: [
        { say: "s31" },
        { do: "revealNav", arg: "achievements" },
        { nav: "achievements", ready: COUNT },
        { spot: p.value ? [COUNT, VALUE] : [COUNT], pad: 5 },
        ...(p.value ? [{ word: amount(p.value)[2], ifWord: true }, { figures: true, when: open }] : []),
        { after: 2, scroll: p.id ? RIBBON : "[data-pa-latest]", block: "center" },
        { spot: [p.id ? RIBBON : "[data-pa-latest]"] },
        { hover: medal, label: "a medal" },
        { after: 3.6, figures: true, when: (a) => !p.value || !open(a) },
        { click: medal, label: "a medal", when: open },
        { wait: READING, label: "the achievement", when: open },
        // Its title, date and details, not the buttons below them.
        { when: open, spot: [{ union: () => Array.from(H.q(READING)?.closest('[role="dialog"]')?.children || []).slice(0, 2) }] },
        { endLine: true },
        { spot: null },
        { key: "Escape", when: open },
        { wait: READING, gone: true, label: "the achievement closed" },
      ],
    };
  },
  guard: { nav: ["achievements"], click: [{ name: "achievement", sel: "[data-ribbon-medal], [data-pa-latest]", row: true }] },
  load: () => import("../../PmoAchievements.jsx"),
};
