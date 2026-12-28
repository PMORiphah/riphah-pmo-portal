// Portfolio demo: what the assistant does while it talks. ACTS[step id] = { show, shut }: `show(el, tools)` works on the page the way
// a person would (it points, presses, types) and returns how to take it back; `shut` closes a window the step opened. Nothing is
// saved: no form is sent, no record is changed. Tools: live() (still this step?), lead(selector) (takes the light along), tap(el)
// (a ring where it presses), facts, fit, on. The portal's own tour (src/tour/act.js) lends the pointing and pressing.
import { choose, find, fire, meet, shown, wait } from "../../../src/tour/act.js";

// ── Small tools ──────────────────────────────────────────────────────────
const NAMED = {
  "@quick": (f) => `[data-quick="${f.ids.sample}"]`,
  "@asked": (f) => `.upd-row[data-project-id="${f.waiting}"]`,
  "@addtask": () => '[data-add]:not([data-add="pending_pr"])',
};
/** A selector; "@name" is one that depends on the data. */
export const spot = (sel, f) => (Array.isArray(sel) ? sel.map((s) => spot(s, f)) : NAMED[sel]?.(f) || sel);

const num = (b) => +(b.textContent.replace(/,/g, "").match(/\d+/) || [0])[0];
const all = (sel, root = document) => [...root.querySelectorAll(sel)].filter(shown);
// Puts text into a box so that React notices.
const put = (el, text) => {
  if (!el?.isConnected) return;
  const kind = el.tagName === "TEXTAREA" ? HTMLTextAreaElement : HTMLInputElement;
  Object.getOwnPropertyDescriptor(kind.prototype, "value").set.call(el, text);
  el.dispatchEvent(new Event("input", { bubbles: true }));
};
// Writes it letter by letter, at the pace of a quick typist.
const write = async (find1, text, { live, still }, pace = 58) => {
  const box = () => (typeof find1 === "string" ? find(find1) : find1);
  if (still) return put(box(), text);
  for (let n = 1; n <= text.length && live(); n++) { put(box(), text.slice(0, n)); await wait(pace * (text[n - 1] === " " ? 1.6 : 0.8 + (n % 3) * 0.2)); }
};
const pressed = async (el, { live, tap }) => { if (!el || !live()) return false; await tap(el); if (!live()) return false; fire.click(el); return true; };
/** Closes the portal's window that holds this thing. */
const closes = (sel) => () => find(sel)?.closest('[role="dialog"]')?.querySelector('[aria-label="Close"]')?.click();
// Points at several things one after the other, and rests on the last one.
const pointAlong = async (list, { live }, ms = 850) => {
  let on = null;
  for (const el of list) { if (!live()) break; fire.unhover(on); fire.hover(on = el); await wait(ms); }
  return () => fire.unhover(on);
};

// ── The steps ────────────────────────────────────────────────────────────
export const ACTS = {
  // Its figures count up again when it is pointed at.
  hero: { show: async (el) => { fire.hover(el); return () => fire.unhover(el); } },

  briefing: {
    show: async (el, t) => {
      const line = el.querySelector("[data-ai-briefing-toggle]");
      await wait(1300);
      if (line?.getAttribute("aria-expanded") !== "false" || !(await pressed(line, t))) return;
      await wait(500);
      if (t.live()) await t.lead("[data-ai-briefing]");
      return () => { const b = find("[data-ai-briefing-toggle]"); if (b?.getAttribute("aria-expanded") === "true") b.click(); };
    },
  },

  // The parts of the budget picture one after the other. The hook is the same in every look.
  budget: {
    show: (el, t) => pointAlong(["su", "df", "approved", "released", "paid"].map((k, n) => el.querySelector(`[data-at="f${n}"]`) || el.querySelector(`[data-k="${k}"]`)).filter(Boolean), t, 950),
  },

  payments: { shut: closes('[data-pay="window"]') },

  // Presses the stage with a short list; the light stays on the path while the sentence is read, and only then goes down to the list.
  stages: {
    show: async (el, t) => {
      await wait(2200);
      const some = all("[data-stage]", el).filter((b) => num(b) > 0).sort((a, b) => num(a) - num(b)), one = some.find((b) => num(b) > 2) || some.at(-1);
      if (!(await pressed(one, t))) return;
      await wait(1500);
      if (t.live()) await t.lead("#dash-project-list", { top: true });
      return () => { if (find("#dash-project-list")) fire.click(find(`[data-stage="${one.dataset.stage}"]`)); };
    },
  },

  register: {
    show: async (el, t) => {
      await wait(1500);
      const box = '[data-tour="projects-search"]';
      if (!find(box) || !t.live()) return;
      await t.tap(find(box));
      await write(box, t.facts.word, t, 110);
      return () => put(find(box), "");
    },
  },

  quick: { shut: closes("[data-quick-update]") },

  search: {
    show: async (el, t) => {
      const box = '[data-tour="search-input"]';
      el.style.maxHeight = `${innerHeight - el.getBoundingClientRect().top - 262}px`;      // a long answer scrolls inside the window and stays clear of the card
      await wait(700);
      await write(box, t.facts.find, t, 130);
    },
    shut: () => find("[data-smart-search-veil]")?.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })),
  },

  // In the highlights the light goes on to the assistant's brief, which has a step of its own in the full tour.
  project: { show: async (el, t) => { if (!t.lite) return; await wait(4300); if (t.live()) await t.lead("[data-ai-project-brief]"); } },

  site: {
    show: async (el, t) => {
      const thumb = (n) => find(`[data-sv-i="${n}"]`);
      for (const n of [1, 2]) { await wait(n === 1 ? 2300 : 2000); if (!t.live() || !thumb(n)) break; fire.click(thumb(n)); }
      return () => fire.click(thumb(0));
    },
  },

  sites: {
    show: async (el, t) => {
      await wait(1900);
      const head = () => all("th", el).find((h) => /^released/i.test(h.textContent.trim()));
      await pressed(head(), t);
    },
  },

  risks: {
    show: async (el, t) => {
      await wait(1900);
      const cell = all("[data-cell]", el).sort((a, b) => num(b) - num(a))[0], key = cell?.dataset.cell;
      if (!(await pressed(cell, t))) return;
      return () => { const c = find(`[data-cell="${key}"]`); if (c) fire.click(c); };
    },
  },

  // It leaves its card, opens in its corner, and answers a real question.
  ask: {
    show: async (el, t) => {
      const panel = '[role="dialog"][aria-label="Portal assistant"]';
      await wait(1100);
      if (!(await pressed(el, t))) return;
      const box = await meet(panel, 2500);
      if (!box || !t.live()) return;
      await wait(260);
      await t.lead(panel);
      await write(`${panel} textarea`, t.facts.question, t, 34);
      await wait(280);
      if (!t.live()) return;
      fire.click(find(`${panel} [aria-label="Send"]`));
      await meet("[data-ai-bubble]", 9000);
      await wait(600);
    },
    shut: async () => {
      const panel = find('[role="dialog"][aria-label="Portal assistant"]');
      if (!panel) return;
      find('[title="Start over"]')?.click(); await wait(30);
      panel.querySelector('[aria-label="Close"]')?.click(); await wait(260);
    },
  },

  // From a rough note to a clear sentence, in the window for a new task. The window is closed without saving.
  enhance: {
    show: async (el, t) => {
      await write('[data-field="title"]', t.facts.task, t, 40);
      await write('[data-field="note"]', t.facts.note, t, 26);
      await wait(350);
      if (!(await pressed(find('[data-enhance="note"] [data-enhance-btn]'), t))) return;
      if (await meet("[data-enhance-result]", 9000) && t.live()) t.fit(el);
      return () => find("[data-enhance-keep]")?.click();
    },
    shut: closes('[data-field="title"]'),
  },

  // A proposal that waits: its checks, and the assistant's second reading. Opening one marks it as seen, so for the length of this step
  // it counts as seen already; afterwards it waits as before.
  review: {
    prepare: (f) => {
      const p = window.__DEMO__.tables.epdd_pdds?.find((x) => x.id === f.proposal);
      if (!p || p.seen_at) return null;
      const was = p.seen_at;
      p.seen_at = new Date().toISOString();
      return () => { p.seen_at = was; };
    },
    show: async (el, t) => {
      await wait(1500);
      const row = find(`[data-pdd="${t.facts.proposal}"]`) || find("[data-pdd]");
      if (!row || !t.live()) return;
      await t.lead(row, { sheen: false });
      await wait(350);
      if (!(await pressed(row, t))) return;
      const checks = ":has(+ [data-rev-allclear])";
      if (await meet(checks, 3000) && await t.lead(checks, { with: ["[data-rev-allclear]", "[data-rev-allclear] + *"] })) await wait(2600);
      if (t.live()) await t.lead("[data-ai-pdd-second]");
    },
    shut: () => find("#root button:has(> .lucide-arrow-left)")?.click(),
  },

  sap: { show: async (el, t) => { await wait(3400); if (t.live()) await t.lead('div:has(> [data-tour="sap-pair"])'); } },

  years: {
    show: async (el, t) => {
      await wait(2600);
      const y = all('[data-tour="all-hero"] [data-year]'), one = y[y.length - 3] || y[0];
      if (!(await pressed(one, t))) return;
      await wait(2300);
      if (t.live()) await t.lead('[data-tour="all-filters"]', { with: ['[data-tour="all-list"]'], top: true });
      return () => { const b = find(`[data-tour="all-hero"] [data-year="${one.dataset.year}"]`); if (b) fire.click(b); };
    },
  },

  report: { shut: () => find('[data-tour="report-back"]')?.click() },

  slides: { show: (el, t) => pointAlong(all("[data-deck]", el).slice(0, 2), t, 1400) },

  // The two ends of one change, side by side.
  log: {
    show: async (el, t) => {
      await wait(1500);
      // One that shows an old and a new value, not only that something happened.
      const told = new Map((window.__DEMO__.tables.activity_log || []).map((a) => [String(a.id), a.details])), full = (r) => { const d = told.get(r.dataset.logId); return d?.changed?.length && d.old && d.new; };
      const rows = all("[data-log-id]"), row = rows.find((r) => full(r) && r.getBoundingClientRect().top > 0) || rows.find((r) => /updated|changed/i.test(r.textContent)) || el, press = row.querySelector('[role="button"]');
      if (!(await pressed(press, t))) return;
      await wait(260);
      if (t.live()) await t.lead(`[data-log-id="${row.dataset.logId}"]`);
      return () => { if (find(`[data-log-id="${row.dataset.logId}"] [data-log-open]`)) press.click(); };
    },
  },

  leader: { show: async (el) => { fire.hover(el); return () => fire.unhover(el); } },

  // One of the six is pressed; the portal comes back in it, and the tour goes on there (DeskTour keeps its place).
  looks: {
    show: async (el, t) => {
      const key = t.on.nextLook(), one = find(`[data-theme-key="${key}"]`);
      if (!one) return;
      await t.on.turn(4200);
      if (!t.live()) return;
      await t.tap(one);
      if (!t.live()) return;
      // The new look opens from the tile that was pressed (src/themeApply.js listens for this).
      const r = one.getBoundingClientRect();
      one.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }));
      t.on.look(() => fire.click(one), key);
    },
    shut: () => { if (find("[data-theme-chooser-panel]")) fire.click(find('[data-tour="theme-chooser"]')); },
  },

  // The panel is opened and a name is written, to show what it does; nothing is applied.
  yours: {
    show: async (el, t) => {
      await wait(1900);
      if (!(await pressed(el, t))) return;
      t.on.panel(true);
      const box = await meet("[data-customise]", 2500);
      if (!box || !t.live()) return;
      t.on.up("top");
      await wait(300);
      await t.lead("[data-customise]", { rad: 0 });
      await wait(500);
      await write('[data-customise] [data-mc="name"]', "Acme Group", t, 90);
    },
    shut: () => find("[data-customise]")?.querySelector('[aria-label="Close"]')?.click(),
  },
};
export { choose };
