// Shared pieces for the Version 2.0 themes (Dec 2026, /preview/ only). Builds on kit.js without changing the seven
// earlier themes: chrome2() = chrome() plus the rules every 2.0 theme relies on.
import { chrome } from "../kit.js";
export { svg, font, live, pointer, once } from "../kit.js";
// the living engine (WebGL / canvas layers, pointer signals, springs, entrances, perf guard): see living.js
export { alive, layer, pulse, livingCss, enterCss, GLSL, rgb } from "./living.js";

export function chrome2(k, o) {
  const H = `html[data-theme="${k}"]`;
  return chrome(k, o) + `
/* 2.0: the projects strip's art layer is always on; each theme sets its own strength */
${H} [data-tour="projects-hero"]::before { opacity: 1; transition: none; }
/* 2.0: chart tooltips are solid */
${H} .recharts-tooltip-wrapper > div { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
`;
}
