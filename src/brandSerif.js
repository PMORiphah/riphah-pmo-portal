// Fraunces, the portal's display serif (Wave 1 visual upgrade, Dec 2026). The Original look had no serif
// loaded, so page titles and the sign-in hero fell back to Inter. The self-hosted OFL file that the
// Monsoon theme already ships (public/themes/fonts/v2/signal-fraunces.woff2, roman, variable weight) is
// registered once under its own family name so it never collides with a theme's @font-face.
// A theme that brings its own display face keeps it: use brandSerif() rather than the constant.
import { activeTheme } from "./themeBoot.js";
import { TYPE } from "./theme.js";

export const FRAUNCES = "'PMO Fraunces', Georgia, 'Times New Roman', serif";

let done = false;
export function loadBrandSerif() {
  if (done || typeof document === "undefined") return;
  done = true;
  try {
    const s = document.createElement("style");
    s.setAttribute("data-pmo-serif", "");
    s.textContent = `@font-face{font-family:'PMO Fraunces';src:url('${import.meta.env.BASE_URL}themes/fonts/v2/signal-fraunces.woff2') format('woff2');font-weight:100 900;font-style:normal;font-display:swap;}`;
    document.head.appendChild(s);
  } catch { /* ignore */ }
}
loadBrandSerif();

// The display serif for the Original look; a theme keeps its own display face.
export const brandSerif = () => (activeTheme() ? TYPE.h1.fontFamily : FRAUNCES);
