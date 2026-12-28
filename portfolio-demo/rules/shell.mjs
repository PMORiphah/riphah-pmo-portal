// Portfolio demo build rules: what the start screen, the demo bar and Make it yours need from the portal. [name, pattern, replacement], see brand.mjs.
// The portal shows its logo as one picture, 132 px wide. In the demo the name is the visitor's own and can be long, so the
// mark is drawn as text and lines (window.__dmMark, src/demoBrand.js): sharp, in the look's own headline type and colours.
const MARK = (kind, style = "") => `<div data-dm-mark=""${style} dangerouslySetInnerHTML={{ __html: window.__dmMark(T, ${kind}) }} />`;
export const SHELL_RULES = [
  ["mark: side menu", '<img src={LOGO} alt="Riphah International University" style={{ width: short ? 120 : 132, display:"block", filter:T.sidebarLogoFilter, opacity:.95 }} />',
    MARK('short ? "short" : "side"')],
  ["mark: narrow side menu", /<div title="Riphah International University" style=\{\{\s*width:34,[\s\S]*?<img src=\{CREST_LOGO\}[^>]*\/>\s*<\/div>/,
    `<div title="Riphah International University" style={{ display:"flex", alignItems:"center", justifyContent:"center", width:40, height:40 }} dangerouslySetInnerHTML={{ __html: window.__dmMark(T, "mini") }} />`],
  ["mark: settings", '<img src={LOGO} alt="" style={{ width:52, filter: T.mode === "light" ? "none" : "brightness(0) invert(1)", opacity:0.85 }} />', MARK('"tiny"')],
  ["mark: team page", /<img src=\{LOGO\} alt="" aria-hidden="true" className="pmo-team-crest" style=\{\{[\s\S]*?\}\} \/>/,
    `<div aria-hidden="true" className="pmo-team-crest" style={{ position:"absolute", right: vpT.isCompact ? -26 : 34, bottom: vpT.isCompact ? -20 : -34, width: vpT.isCompact ? 170 : 270, opacity:0.07, zIndex:-1, pointerEvents:"none" }} dangerouslySetInnerHTML={{ __html: window.__dmMark(T, "ghost") }} />`],
];
