// Folio (Version 2.0, preview only). PLACEHOLDER: the builder replaces this file.
import { chrome2, live } from "./kit2.js";

export default function folio() {
  return {
    key: "folio", name: "Folio", mode: "light", group: "2.0",
    blurb: "The portal set like an annual report on bright cool stock: optical-size serif, engraved rules, a fiscal-year folio and ink-sharp figures.",
    swatch: { side: "#111111", page: "#1A1A1A", hero: "#222222", accent: "#E0A94A", line: "#4A9BE0" },
    tokens: {},
    css: chrome2("folio", { tip: "#1E1E20", navActive: "rgba(255,255,255,0.08)", navOn: "#FFFFFF", rail: "#E0A94A", tile: "rgba(255,255,255,0.08)", icon: "#E0A94A", hoverIcon: "#FFFFFF", tabOn: "#E0A94A" }),
    live(o) { live(o); },
  };
}
