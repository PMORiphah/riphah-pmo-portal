// Portfolio demo build rules: what the guided tour needs from the portal. [name, pattern, replacement], see brand.mjs.
export const TOUR_RULES = [
  // The colours of the look in use: the tour's card, light and curtain take them.
  ["App: colours for the demo's tour", "  const T = dark ? DK : LT;\n  const vp = useViewport();", "  const T = dark ? DK : LT;\n  if (window.__DEMO__) window.__DEMO__.T = T;\n  const vp = useViewport();"],
  // While the demo's tour runs, also across a reload (another role, another look), the portal's notices and pop-ups wait.
  ["App: notices wait for the demo's tour", "useState(() => !!staying());", "useState(() => !!staying() || !!window.__DEMO__?.touring?.());"],
  ["TourGuide: notices wait for the demo's tour", "if (!at || !allowed || small) { N.current.onRunning(false); return undefined; }", "if (!at || !allowed || small) { N.current.onRunning(!!window.__DEMO__?.touring?.()); return undefined; }"],
  // The portal's phone tour with the demo's cards, a light stand-in for its still pictures (two megabytes) and a way to its maker.
  ["PhoneTour: the demo's cards", 'import { cardsFor } from "./phoneCards.js";', 'import { cardsFor } from "../../portfolio-demo/src/tour/phoneCards.js"; import { Talk } from "../../portfolio-demo/src/tour/PhoneTour.jsx";'],
  ["PhoneTour: light stills", 'import { Still } from "./phone/Still.jsx";', 'import { Still } from "../../portfolio-demo/src/tour/PhoneStill.jsx";'],
  ["PhoneTour: its name", "PMO Portal</span>\n", "Guided tour</span>\n"],
  ["PhoneTour: Escape and Tab reach the link", '[...root.current.querySelectorAll("button")]', '[...root.current.querySelectorAll("button,a")]'],
  ["PhoneTour: a swipe over the link", 'button: e.target.closest("button") };', 'button: e.target.closest("button,a") };'],
  ["PhoneTour: two ways on", '<div className="pt-nav"><button type="button" className="pt-back"', '<div className="pt-nav">{last ? <Talk /> : <button type="button" className="pt-back"'],
  ["PhoneTour: two ways on, end", '<ArrowLeft size={22} aria-hidden="true" /></button>', '<ArrowLeft size={22} aria-hidden="true" /></button>}'],
  ["Phone scenes: goods", '[["Computers", "info"]', '[["Monitors", "info"]'],
  // Two sums that, once the page is made small, can read like the code of a real site and stop the build ("I-14*r").
  ["Glass: sums the other way round", /\(R\) => R - 7 \* U/g, "(R) => -7 * U + R"],
  ["PhoneTour: last button", '"Open the portal"', '"Explore"'],
];
