// Scene 25: Deliverables, then the change request (PCR) of the same project. The shape is described in index.js.
import { sayInt, sayNumber } from "../live/say.js";
import { deliverablesIds } from "../live/deliverables.js";

const SUMMARY = '[data-deliv="summary"]', SEARCH = '[data-tour="projects-search"]', MONEY = '[data-pcr-reading="{delivDoc}"] [data-pcr-money]';
const PCR_FILE = /(^|[^a-z])pcr([^a-z]|$)|change[\s_-]*request/i;   // ProjectPcr.jsx
const DONE = new Set(["delivered", "installed", "handed_over"]);     // Deliverables.jsx
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const million = (v) => (v >= 1e6 ? [(v / 1e6).toFixed(1), "million"] : [String(Math.round(v / 1e3)), "thousand"]);

export default {
  scene: 25, key: "deliver", title: "Deliverables",
  // The list without its notes, reasons and names; of a change request only what the PMO has checked, without its written answers.
  tables: {
    project_deliverables: { cols: "id:u,project_id:u,title:t,qty:n,unit:t,unit_cost:n,total:n,currency:t,source:t,confirmed:b,superseded:b,status:t,status_date:d,line_no:n,sort_order:n,pdd_id:n,pcr_id:u,"
      + "prev_total:n,price_changed_at:ts,revised_title:t,revised_qty:n,revised_unit:t,revised_unit_cost:n,revised_total:n", rows: 5000 },
    project_pcrs: { cols: "id:u,project_id:u,attachment_id:u,pcr_date:d,pcr_label:t,change_name:t,change_types:j,baseline_cost:n,additional_cost:n,revised_cost:n,start_date:d,finish_date:d,deliverables:j,"
      + "confirmed:b,confirmed_at:ts,read_at:ts", filter: "confirmed=is.true", rows: 1000 },
  },
  // One with a checked change request, then one with something delivered, then a revised item, then the project scenes 6 to 8 follow.
  plan: (tables, ctx, plan) => {
    const docs = (tables.project_attachments || []).filter((a) => a.kind === "document"), open = new Set(deliverablesIds({ ...tables, project_attachments: docs })), of = {}, reading = {};
    for (const d of tables.project_deliverables || []) if (!d.superseded && open.has(d.project_id)) (of[d.project_id] ||= []).push(d);
    // The newest change request, as the PCR tab puts it on top.
    for (const r of [...(tables.project_pcrs || [])].sort((a, b) => cmp(b.pcr_date || "", a.pcr_date || "") || cmp(a.id, b.id)))
      if (r.confirmed && r.additional_cost != null && docs.some((a) => a.id === r.attachment_id && PCR_FILE.test(a.file_name || ""))) reading[r.project_id] ||= r;
    const one = (tables.projects || []).filter((p) => of[p.id] && of[p.id].every((d) => d.confirmed)).map((p) => {
      const list = of[p.id], r = reading[p.id] || null;
      return { id: p.id, search: p.code && p.code !== "-" ? p.code : p.name, code: p.code, n: list.length, done: list.filter((d) => DONE.has(d.status)).length, revised: list.filter((d) => d.revised_title).length,
        doc: r?.attachment_id ?? null, add: r && Number(r.additional_cost) >= 1000 ? Number(r.additional_cost) : 0 };
    }).sort((a, b) => !!b.doc - !!a.doc || !!b.done - !!a.done || !!b.revised - !!a.revised || (b.id === plan.story?.id) - (a.id === plan.story?.id) || b.n - a.n || cmp(a.id, b.id))[0];
    return one ? { skip: null, ...one, story: one.id === plan.story?.id } : { skip: "no project has a confirmed list of deliverables yet" };
  },
  slots: {
    // "Of 6 deliverables, 2 have arrived"; another project than the one followed so far is announced.
    delivDone: (p) => {
      const say = (f) => {
        const n = f(p.n), some = p.done && p.done < p.n;
        const w = p.n === 1 ? `its one deliverable ${p.done ? "has arrived" : "has yet to arrive"}` : some ? `of ${n} deliverables, ${f(p.done)} ${p.done === 1 ? "has" : "have"} arrived` : p.done ? `all ${n} deliverables have arrived` : `none of ${n} deliverables has arrived yet`;
        return p.story ? w[0].toUpperCase() + w.slice(1) : `Another project: ${w}`;
      };
      return { cap: say(String), say: say(sayInt), screen: `${p.done} of ${p.n} delivered` };
    },
    delivRev: (p) => { const w = p.revised === 1 ? " was revised" : " were revised"; return { cap: p.revised + w, say: sayInt(p.revised) + w, screen: `${p.revised} revised` }; },
    delivAdd: (p) => { const [n, w] = million(p.add); return { cap: `${n} ${w}`, say: `${sayNumber(n)} ${w}`, screen: `+${Math.round(p.add).toLocaleString("en-US")}` }; },
  },
  vars: (p) => ({ delivDoc: p.doc }),
  lines: [
    { id: "s25", minHold: 3.8,
      main: [
        { name: "pcr", when: (p) => !!p.doc || !p.done, caption: "{delivDone}.", figures: [`delivDone@${SUMMARY}`] },
        { name: "revised", when: (p) => p.revised > 0, caption: "{delivDone}; {delivRev}.", figures: [`delivDone@${SUMMARY}`, `delivRev@${SUMMARY}`] },
        { name: "main", caption: "{delivDone}, each ticked with its date.", figures: [`delivDone@${SUMMARY}`] },
      ],
      short: "{delivDone}.", fallbacks: ["short"], bare: "What a project buys is ticked off as it arrives." },
    { id: "s25b", minHold: 3.2, skipWhen: (plan) => !plan.deliver || !!plan.deliver.skip || !plan.deliver.doc, skipNote: null,
      main: [
        { name: "add", when: (p) => p.add > 0, caption: "A change request adds {delivAdd}.", figures: [`delivAdd@${MONEY}`] },
        { name: "main", caption: "A change request, read and checked, is kept beside them." },
      ],
      short: "A change request is kept beside them.", fallbacks: [], bare: "short" },
  ],
  steps: (H, p) => {
    const row = `tr${H.attr("data-project-id", p.id)}`, HEAD = '[data-tour="detail-hero"]';
    const here = () => { const h = H.q(HEAD); return !!h && (p.story ? H.storyOpen() : H.hasText(h, p.search)); };
    const out = () => !here(), inside = () => !!H.q(HEAD) && !here();
    return {
      page: "proj",
      beats: [
        { say: "s25" },
        // From the project before it, or from anywhere: the list, its row, the project.
        { spot: null, when: out },
        { click: H.NAV("proj"), when: inside, label: "back to the projects" },
        { nav: "proj", ready: SEARCH, under: true, when: out },
        { type: SEARCH, text: p.search, cps: 60, when: out },
        { click: row, turn: "proj", then: { wait: HEAD }, when: out, label: "the project's row" },
        { tab: "deliverables", ready: SUMMARY },
        { spot: [() => H.qa(`${SUMMARY} span`).find((e) => /delivered/.test(e.textContent))], fit: true, pad: 12 },
        { after: 2.2, figures: true },
        // The first things on the list, with their ticks.
        { when: () => !p.doc, word: "each", frac: 0.6, spot: [{ union: () => H.qa(".deliv-row").slice(0, 3) }] },
        ...(p.doc ? [
          { say: "s25b" },
          { tab: "pcr", ready: "[data-pcr-money]" },
          { spot: [() => H.q(`${H.attr("data-pcr-reading", p.doc)} [data-pcr-money]`)?.children[1]?.lastElementChild], fit: true, pad: 8 },
        ] : []),
      ],
    };
  },
  guard: { tab: ["deliverables", "pcr"] },
  load: () => import("../../ProjectPcr.jsx"),
};
