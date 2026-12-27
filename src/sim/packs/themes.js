// Scene 22: Six looks. The shape is described in index.js.
import { V2_META } from "../../themes/v2/manifest.js";

const OPEN = '[data-tour="theme-chooser"]', PANEL = "[data-theme-chooser-panel]", LOOKS = `${PANEL} [data-theme-key]`;
const KEYS = ["original-light", "original-dark", ...V2_META.map((t) => t.key)], NAMES = V2_META.map((t) => t.name);
const COUNT = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"][KEYS.length] || "Many";

export default {
  scene: 22, key: "themes", title: "Six looks",
  plan: () => ({ skip: null }),
  lines: [{ id: "s22", minHold: 6,
    main: [{ name: "main", caption: `${COUNT} looks, the same figures: light, dark, ${NAMES.slice(0, -1).join(", ")} and ${NAMES.at(-1)}.` }],
    short: `${COUNT} looks to choose from, with the same figures in each.` }],
  steps: (H) => {
    const open = () => !!H.q(PANEL), drawn = () => H.qa(`${LOOKS} img`).every((i) => i.complete), light = (k) => ({ spot: [`${PANEL} ${H.attr("data-theme-key", k)}`], pad: 6, view: "whole" });
    return {
      page: "cmd",
      beats: [
        { say: "s22" },
        { nav: "cmd", ready: '[data-tour="hero-total"]' },
        { click: OPEN, unless: open, label: "Themes" },
        { wait: LOOKS, min: KEYS.length, label: "the looks" },
        { test: drawn, label: "their pictures", timeout: 1.5, soft: true },
        // Each look is lit as its name is said. Nothing is pressed: a press would change the look.
        ...KEYS.map((k, i) => ({ word: ["light", "dark", ...NAMES][i], ifWord: true, ...light(k) })),
        { endLine: true },
        { key: "Escape", when: open },
        { wait: PANEL, gone: true },
      ],
    };
  },
  guard: { click: [{ name: "themes", sel: OPEN }] },
  load: () => Promise.all(KEYS.map((k) => { const i = new Image(); i.src = `${import.meta.env.BASE_URL}themes/looks/${k}.webp`; return i.decode().catch(() => null); })),
};
