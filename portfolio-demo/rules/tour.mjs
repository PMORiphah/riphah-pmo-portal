// Portfolio demo build rules: what the guided tour needs from the portal. [name, pattern, replacement], see brand.mjs.
export const TOUR_RULES = [
  // The colours of the look in use: the tour's card, light and curtain take them.
  ["App: colours for the demo's tour", "  const T = dark ? DK : LT;\n  const vp = useViewport();", "  const T = dark ? DK : LT;\n  if (window.__DEMO__) window.__DEMO__.T = T;\n  const vp = useViewport();"],
  // While the demo's tour runs, also across a reload (another role, another look), the portal's notices and pop-ups wait.
  ["App: notices wait for the demo's tour", "useState(() => !!staying());", "useState(() => !!staying() || !!window.__DEMO__?.touring?.());"],
  ["TourGuide: notices wait for the demo's tour", "if (!at || !allowed || small) { N.current.onRunning(false); return undefined; }", "if (!at || !allowed || small) { N.current.onRunning(!!window.__DEMO__?.touring?.()); return undefined; }"],
];
