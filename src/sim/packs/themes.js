// Scene 22: Six looks. The shape is described in index.js. The palette button is shown and pressed, then the film itself shows the looks (director/SixLooks.jsx):
// the portal is not changed, and nothing of the chooser is opened.
import { LOOKS, loadLooks } from "../director/looks.js";

const OPEN = '[data-tour="theme-chooser"]', COUNT = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight"][LOOKS.length] || String(LOOKS.length);

export default {
  scene: 22, key: "themes", title: "Six looks",
  plan: () => ({ skip: null }),
  lines: [{ id: "s22", minHold: 7,
    main: [{ name: "main", caption: `Everyone can choose a look. There are ${COUNT}, and the figures stay the same.` }],
    short: `Everyone can choose one of ${COUNT} looks.` }],
  steps: () => ({
    beats: [
      { say: "s22" },
      { spot: [OPEN], pad: 5, view: "whole" },
      { word: "choose", frac: 0.2, looks: OPEN, label: "Themes" },
      { endLine: true },
      { looks: null, dark: true },   // the pictures go out, and the six gold windows draw together into the arch of the next chapter
      { hold: 0.35, short: 0.35 },
    ],
  }),
  guard: {},
  load: loadLooks,
};
