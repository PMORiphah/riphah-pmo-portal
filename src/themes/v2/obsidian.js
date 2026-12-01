// Obsidian (Version 2.0, preview only). PLACEHOLDER: the builder replaces this file.
import { chrome2, live } from "./kit2.js";

export default function obsidian() {
  return {
    key: "obsidian", name: "Obsidian", mode: "dark", group: "2.0",
    blurb: "A graphite instrument lit by one soft overhead light and a single orange index. The figures stay the brightest thing on screen.",
    swatch: { side: "#111111", page: "#1A1A1A", hero: "#222222", accent: "#E0A94A", line: "#4A9BE0" },
    tokens: {},
    css: chrome2("obsidian", { tip: "#1E1E20", navActive: "rgba(255,255,255,0.08)", navOn: "#FFFFFF", rail: "#E0A94A", tile: "rgba(255,255,255,0.08)", icon: "#E0A94A", hoverIcon: "#FFFFFF", tabOn: "#E0A94A" }),
    live(o) { live(o); },
  };
}
