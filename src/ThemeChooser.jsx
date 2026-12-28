// The theme picker (23 Dec 2026, PMO): exactly six looks, each a picture of the real dashboard. The Original in light
// and dark (Budget funnel and four cards), and four living themes, each with its own living budget. A palette button in
// the top bar opens it as a window; ThemeGallery is shared with Settings → Appearance. The choice is kept on this
// device; moving to or from a living theme reloads the page (its colours are read once at start-up), while the
// Original's light and dark switch at once.
import { useState } from "react";
import { Palette, Check } from "lucide-react";
import { IconButton, Dialog } from "./ui.jsx";
import { brandSerif } from "./brandSerif.js";
import { themeList, activeTheme, chooseTheme, saveMode } from "./themeBoot.js";
import { LIVING_FOR } from "./living/views.js";

const ORIGINALS = [
  { key: null, look: "original-light", name: "Original light", mode: "light", dash: "Budget funnel", blurb: "Clean white and navy.",
    swatch: { side: "#F7FAFD", page: "#EEF2F7", hero: "#14395C", accent: "#B5832C", line: "#2F7BC4" } },
  { key: null, look: "original-dark", name: "Original dark", mode: "dark", dash: "Budget funnel", blurb: "Deep navy and gold.",
    swatch: { side: "#0D2440", page: "#070E1B", hero: "#14395C", accent: "#E0A94A", line: "#4A9BE0" } },
];
const picture = (look) => `${import.meta.env.BASE_URL}themes/looks/${look}.webp`;

const CSS = `
.pmo-looks{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr))}
@media (min-width:900px){.pmo-looks{grid-template-columns:repeat(3,minmax(0,1fr))}}
.pmo-look{transition:transform .28s cubic-bezier(.2,.8,.2,1), box-shadow .28s ease, border-color .2s ease}
.pmo-look:hover{transform:translateY(-3px)}
.pmo-look:active{transform:translateY(-1px)}
.pmo-look img{transition:transform 1.4s cubic-bezier(.2,.8,.2,1)}
.pmo-look:hover img,.pmo-look:focus-visible img{transform:scale(1.045)}
@media (prefers-reduced-motion: reduce){.pmo-look,.pmo-look img{transition:none}.pmo-look:hover,.pmo-look:hover img{transform:none}}
`;

/** The six looks. setDark: switches the Original's light or dark in place. autoFocusCurrent: only inside the window.
 *  onKeep: the look in use was pressed, or the Original switched in place. budget: false for a project manager, who has
 *  no dashboard, so nothing is said about how the budget is shown. */
export function ThemeGallery({ T, isCompact, setDark, autoFocusCurrent = false, onKeep, budget = true }) {
  const current = activeTheme();
  const items = [...ORIGINALS, ...themeList().map((t) => ({ ...t, look: t.key, dash: LIVING_FOR[t.key]?.name }))];
  const using = current || (T.mode === "light" ? "original-light" : "original-dark");
  const pick = (it) => {
    if (it.look === using) { onKeep?.(); return; }
    if (!it.key) {
      if (!current && setDark) { setDark(it.mode === "dark"); onKeep?.(); return; }
      saveMode(it.mode);
    }
    chooseTheme(it.key, it);
  };
  return (
    <div data-theme-gallery="" role="radiogroup" aria-label="Themes" className="pmo-looks">
      <style>{CSS}</style>
      {items.map((it) => {
        const on = it.look === using;
        return (
          <button key={it.look} type="button" role="radio" aria-checked={on} className="pmo-look pmo-focusable" autoFocus={autoFocusCurrent && on}
            data-theme-key={it.look} onClick={() => pick(it)}
            style={{ display: "flex", flexDirection: "column", textAlign: "left", minWidth: 0, width: "100%", padding: 0, borderRadius: 14, overflow: "hidden",
              cursor: "pointer", color: T.text, background: T.surfaceRaised || T.card2,
              border: `1px solid ${on ? T.gold : T.border}`, boxShadow: on ? `0 0 0 2px ${T.gold}` : T.shadowSm || "none" }}>
            <span style={{ position: "relative", display: "block", width: "100%", aspectRatio: isCompact ? "16 / 9" : "16 / 10", overflow: "hidden",
              background: `linear-gradient(90deg, ${it.swatch.side} 0 18%, ${it.swatch.page} 18%)` }}>
              <img src={picture(it.look)} alt="" loading="lazy" decoding="async" draggable={false}
                onError={(e) => { e.currentTarget.style.visibility = "hidden"; }}
                style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "left top", display: "block" }} />
              {on && (
                <span style={{ position: "absolute", right: 10, top: 10, display: "inline-flex", alignItems: "center", gap: 5, padding: "4px 10px",
                  borderRadius: 999, background: "#0B1526", color: "#fff", fontSize: 12, fontWeight: 600, boxShadow: "0 2px 10px rgba(0,0,0,.35)" }}>
                  <Check size={13} color="#E0A94A" aria-hidden="true" />In use
                </span>
              )}
            </span>
            <span style={{ display: "block", padding: "12px 14px 14px", minWidth: 0 }}>
              <span style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10 }}>
                <span style={{ fontFamily: brandSerif(), fontSize: 18, fontWeight: 600, lineHeight: 1.2 }}>{it.name}</span>
                <span style={{ fontSize: 12.5, color: T.muted, whiteSpace: "nowrap" }}>{it.key ? (it.mode === "light" ? "Light" : "Dark") : ""}</span>
              </span>
              <span style={{ display: "block", fontSize: 13, lineHeight: 1.5, color: T.textSoft, marginTop: 5 }}>{budget ? it.blurb : it.blurb.replace(/^(.*?\.)\s.*$/, "$1")}</span>
              {budget && <span style={{ display: "block", fontSize: 12.5, lineHeight: 1.5, color: T.muted, marginTop: 4 }}>Budget shown as: {it.dash}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default function ThemeChooser({ T, isCompact, setDark, budget }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconButton T={T} data-tour="theme-chooser" icon={Palette} active={open} onClick={() => setOpen(o => !o)}
        title="Themes" aria-haspopup="dialog" aria-expanded={open} />
      {open && (
        <Dialog T={T} onClose={() => setOpen(false)} icon={Palette} width={1080} isMobile={isCompact || undefined} zIndex={2000}
          title="Choose your look" sub="Kept on this device. Figures, pages and access are the same in every look; the pictures show sample figures."
          aria-label="Choose a theme" data-theme-chooser-panel="">
          <ThemeGallery T={T} isCompact={isCompact} setDark={setDark} autoFocusCurrent budget={budget} onKeep={() => setOpen(false)} />
        </Dialog>
      )}
    </>
  );
}
